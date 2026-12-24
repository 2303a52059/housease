from sqlalchemy import Column, Integer, String
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, nullable=True)
    password_hash = Column(String, nullable=False)


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_email = Column(String, index=True, nullable=False)
    service = Column(String, nullable=False)
    address = Column(String, nullable=False)
    date = Column(String, nullable=False)
    time = Column(String, nullable=False)
    notes = Column(String, nullable=True)
    status = Column(String, default="Requested", nullable=False)