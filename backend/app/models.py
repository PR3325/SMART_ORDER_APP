from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)  # retailer, wholesaler, seller, entrepreneur
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class WholesalerProfile(Base):
    __tablename__ = "wholesaler_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    shop_name = Column(String, nullable=False, index=True)
    city = Column(String, nullable=False, index=True)
    address = Column(String, default="")
    pincode = Column(String, default="")


class WholesalerProduct(Base):
    __tablename__ = "wholesaler_products"

    id = Column(Integer, primary_key=True, index=True)
    wholesaler_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String, nullable=False, index=True)
    unit = Column(String, nullable=False)  # kg, litre, packet, box
    category = Column(String, default="General")
    stock_qty = Column(Float, default=0)
    reorder_level = Column(Float, default=10)
    is_active = Column(Boolean, default=True)


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    retailer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    wholesaler_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    status = Column(String, default="placed")  # placed, confirmed, packed, out_for_delivery, delivered, cancelled
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("wholesaler_products.id"), nullable=True)
    product_name = Column(String, nullable=False)
    requested_qty = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    final_unit_price = Column(Float, nullable=True)  # Private; filled by wholesaler when billing

    order = relationship("Order", back_populates="items")
class RetailerPrice(Base):
    __tablename__ = "retailer_prices"

    id = Column(Integer, primary_key=True, index=True)
    wholesaler_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    retailer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("wholesaler_products.id"), nullable=False, index=True)
    unit_price = Column(Float, nullable=False)


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), unique=True, nullable=False, index=True)
    wholesaler_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    retailer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    invoice_number = Column(String, unique=True, nullable=False, index=True)
    total_amount = Column(Float, nullable=False)
    issued_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))