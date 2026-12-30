from datetime import datetime
from typing import Literal, Optional, List
from pydantic import BaseModel, EmailStr

UserRole = Literal["retailer", "wholesaler", "seller", "entrepreneur"]
OrderStatus = Literal["placed", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"]


class UserRegister(BaseModel):
    name: str
    email: EmailStr
    phone: str
    password: str
    role: UserRole


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    phone: str
    role: UserRole

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class WholesalerProfileCreate(BaseModel):
    shop_name: str
    city: str
    address: str = ""
    pincode: str = ""


class WholesalerProfileResponse(WholesalerProfileCreate):
    user_id: int

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    name: str
    unit: str
    category: str = "General"
    stock_qty: float = 0
    reorder_level: float = 10


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None
    category: Optional[str] = None
    stock_qty: Optional[float] = None
    reorder_level: Optional[float] = None
    is_active: Optional[bool] = None


class ProductResponse(BaseModel):
    id: int
    wholesaler_id: int
    name: str
    unit: str
    category: str
    stock_qty: float
    reorder_level: float
    is_active: bool

    model_config = {"from_attributes": True}


class OrderItemCreate(BaseModel):
    product_id: Optional[int] = None
    product_name: str
    requested_qty: float
    unit: str


class OrderCreate(BaseModel):
    wholesaler_id: int
    items: List[OrderItemCreate]


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderItemResponse(BaseModel):
    id: int
    product_id: Optional[int]
    product_name: str
    requested_qty: float
    unit: str
    final_unit_price: Optional[float]

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: int
    retailer_id: int
    wholesaler_id: int
    status: str
    created_at: datetime
    items: List[OrderItemResponse]

    model_config = {"from_attributes": True}
class InvoiceItemPrice(BaseModel):
    order_item_id: int
    unit_price: float


class GenerateInvoiceRequest(BaseModel):
    items: List[InvoiceItemPrice]


class InvoiceResponse(BaseModel):
    id: int
    order_id: int
    wholesaler_id: int
    retailer_id: int
    invoice_number: str
    total_amount: float
    issued_at: datetime
    items: List[OrderItemResponse]

    model_config = {"from_attributes": True}
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}