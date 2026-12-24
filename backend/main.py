from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from typing import Optional

from database import engine, Base, get_db
from models import User, Booking

# Create database tables automatically on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Housease API", version="1.0.0")

# Allow React frontend to communicate with this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Tighten this to your Vercel URL when deploying
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# The 6 household services from the Housease catalog
SERVICES = [
    {
        "id": 1,
        "name": "Electrician",
        "description": "Electrical repairs, switches and fittings",
        "price": 199,
    },
    {
        "id": 2,
        "name": "Plumber",
        "description": "Leak repairs, taps and pipe maintenance",
        "price": 199,
    },
    {
        "id": 3,
        "name": "Carpenter",
        "description": "Furniture repair and installation",
        "price": 249,
    },
    {
        "id": 4,
        "name": "Home Cleaning",
        "description": "Basic home and room cleaning",
        "price": 299,
    },
    {
        "id": 5,
        "name": "Appliance Repair",
        "description": "Basic appliance inspection and repair",
        "price": 249,
    },
    {
        "id": 6,
        "name": "Painting",
        "description": "Wall painting and touch-up services",
        "price": 499,
    },
]


# ---------- Request Schemas ----------
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1)
    email: EmailStr
    phone: str = Field(..., min_length=1)
    password: str = Field(..., min_length=6)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class BookingRequest(BaseModel):
    user_email: EmailStr
    service: str = Field(..., min_length=1)
    address: str = Field(..., min_length=1)
    date: str = Field(..., min_length=1)
    time: str = Field(..., min_length=1)
    notes: Optional[str] = ""


# ---------- Routes ----------
@app.get("/")
def root():
    return {"message": "Housease API is running"}


@app.post("/register", status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.lower()
    existing_user = db.query(User).filter(User.email == normalized_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email is already registered.")

    new_user = User(
        name=payload.name.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        password_hash=pwd_context.hash(payload.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "Account created successfully", "email": new_user.email}


@app.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not pwd_context.verify(payload.password, user.password_hash):
        raise HTTPException(
            status_code=401, detail="Invalid login. Please register first."
        )

    return {
        "message": "Login successful",
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
    }


@app.get("/services")
def get_services():
    return SERVICES


@app.post("/bookings", status_code=201)
def create_booking(payload: BookingRequest, db: Session = Depends(get_db)):
    normalized_email = payload.user_email.lower()
    new_booking = Booking(
        user_email=normalized_email,
        service=payload.service.strip(),
        address=payload.address.strip(),
        date=payload.date.strip(),
        time=payload.time.strip(),
        notes=payload.notes.strip() if payload.notes else "",
        status="Requested",
    )
    db.add(new_booking)
    db.commit()
    db.refresh(new_booking)
    return {"message": "Booking requested successfully", "booking_id": new_booking.id}


@app.get("/bookings/{email}")
def get_bookings(email: str, db: Session = Depends(get_db)):
    normalized_email = email.lower()
    bookings = (
        db.query(Booking)
        .filter(Booking.user_email == normalized_email)
        .order_by(Booking.id.desc())
        .all()
    )
    return bookings
class StatusUpdateRequest(BaseModel):
    status: str = Field(..., min_length=1)


@app.delete("/bookings/{booking_id}")
def cancel_booking(booking_id: int, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    db.delete(booking)
    db.commit()
    return {"message": "Booking cancelled successfully."}


@app.get("/admin/bookings")
def get_all_bookings(db: Session = Depends(get_db)):
    bookings = db.query(Booking).order_by(Booking.id.desc()).all()
    return bookings


@app.patch("/bookings/{booking_id}/status")
def update_booking_status(
    booking_id: int, payload: StatusUpdateRequest, db: Session = Depends(get_db)
):
    allowed = {"Requested", "Confirmed", "Completed", "Cancelled"}
    if payload.status not in allowed:
        raise HTTPException(status_code=400, detail="Invalid status value.")
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    booking.status = payload.status
    db.commit()
    db.refresh(booking)
    return {"message": "Status updated", "booking": booking}