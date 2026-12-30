from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user
from app.models import (
    User,
    WholesalerProfile,
    WholesalerProduct,
    Order,
    OrderItem,
    RetailerPrice,
    Invoice,
    Notification,
)
from app.schemas import (
    WholesalerProfileCreate,
    WholesalerProfileResponse,
    ProductCreate,
    ProductUpdate,
    ProductResponse,
    OrderCreate,
    OrderResponse,
    OrderStatusUpdate,
    GenerateInvoiceRequest,
    InvoiceResponse,
    NotificationResponse,
)

router = APIRouter(prefix="/wholesale", tags=["Wholesale Marketplace"])


def require_role(user: User, role: str):
    if user.role != role:
        raise HTTPException(status_code=403, detail=f"Only {role} accounts can access this")


# 1. Wholesaler sets their shop profile
@router.post("/profile", response_model=WholesalerProfileResponse)
def upsert_wholesaler_profile(
    payload: WholesalerProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_role(current_user, "wholesaler")
    profile = db.query(WholesalerProfile).filter(WholesalerProfile.user_id == current_user.id).first()
    if profile:
        profile.shop_name = payload.shop_name
        profile.city = payload.city
        profile.address = payload.address
        profile.pincode = payload.pincode
    else:
        profile = WholesalerProfile(user_id=current_user.id, **payload.model_dump())
        db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


# 2. Retailer searches wholesalers by city or shop name
@router.get("/wholesalers", response_model=List[WholesalerProfileResponse])
def discover_wholesalers(
    city: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(WholesalerProfile)
    if city:
        query = query.filter(WholesalerProfile.city.ilike(f"%{city}%"))
    if q:
        query = query.filter(WholesalerProfile.shop_name.ilike(f"%{q}%"))
    return query.all()


# 3. Wholesaler manages their own products & stock
@router.post("/products", response_model=ProductResponse, status_code=201)
def add_product(
    payload: ProductCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_role(current_user, "wholesaler")
    product = WholesalerProduct(wholesaler_id=current_user.id, **payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/products/mine", response_model=List[ProductResponse])
def get_my_products(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_role(current_user, "wholesaler")
    return db.query(WholesalerProduct).filter(WholesalerProduct.wholesaler_id == current_user.id).all()


@router.patch("/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_role(current_user, "wholesaler")
    product = (
        db.query(WholesalerProduct)
        .filter(WholesalerProduct.id == product_id, WholesalerProduct.wholesaler_id == current_user.id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return product


# Retailer views a specific wholesaler's active catalogue (no private prices shown)
@router.get("/wholesalers/{wholesaler_id}/products", response_model=List[ProductResponse])
def view_wholesaler_catalogue(
    wholesaler_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(WholesalerProduct)
        .filter(WholesalerProduct.wholesaler_id == wholesaler_id, WholesalerProduct.is_active == True)
        .all()
    )


# 4. Retailer submits an order
@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    payload: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_role(current_user, "retailer")
    if not payload.items:
        raise HTTPException(status_code=400, detail="Order must include at least one item")

    order = Order(retailer_id=current_user.id, wholesaler_id=payload.wholesaler_id, status="placed")
    db.add(order)
    db.flush()

    for item in payload.items:
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=item.product_id,
                product_name=item.product_name,
                requested_qty=item.requested_qty,
                unit=item.unit,
            )
        )
    db.commit()
    db.refresh(order)
    return order


# 5. View orders (privacy-scoped by role)
@router.get("/orders", response_model=List[OrderResponse])
def list_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "retailer":
        return db.query(Order).filter(Order.retailer_id == current_user.id).order_by(Order.created_at.desc()).all()
    if current_user.role == "wholesaler":
        return db.query(Order).filter(Order.wholesaler_id == current_user.id).order_by(Order.created_at.desc()).all()
    raise HTTPException(status_code=403, detail="Only retailers and wholesalers have wholesale orders")


# 6. Wholesaler updates order status & automatically notifies the retailer
@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_role(current_user, "wholesaler")
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.wholesaler_id == current_user.id,
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = payload.status
    readable_status = payload.status.replace("_", " ").title()

    db.add(
        Notification(
            user_id=order.retailer_id,
            title=f"Order #{order.id} Update",
            message=f"Your order #{order.id} is now {readable_status}.",
        )
    )
    db.commit()
    db.refresh(order)
    return order


# 7. Get notifications for the logged-in user
@router.get("/notifications", response_model=List[NotificationResponse])
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )


# 8. Mark a notification as read
@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id,
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif

