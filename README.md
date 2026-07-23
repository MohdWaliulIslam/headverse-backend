#  HeadVerse Backend

> RESTful backend API for the HeadVerse Multi-Vendor Headphone E-Commerce Platform.

The backend is built using Node.js, Express.js, and MongoDB Atlas. It provides secure authentication, role-based authorization, product management, order processing, payment verification, and cloud image storage.

---

#  Tech Stack

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT Authentication
- bcrypt
- Cookie Parser
- Express Rate Limiter
- Multer
- Morgan

---

#  Third-Party Services

- Cloudinary
- Razorpay

---

#  Features

## Authentication

- JWT Authentication
- Role-Based Authorization
- Password Hashing
- Protected Routes

---

## Customer APIs

- Authentication
- Products
- Categories
- Cart
- Wishlist
- Shipping Address
- Coupons
- Orders

---

## Seller APIs

- Seller Registration
- Seller Approval
- Product Management
- Order Management
- Profile Management

---

## Admin APIs

- Dashboard Analytics
- User Management
- Seller Management
- Product Management
- Category Management
- Banner Management
- Coupon Management
- Inventory Monitoring
- Contact Management

---

#  Payment

- Razorpay Integration
- Payment Verification
- Automatic Order Creation

---

#  Cloud Storage

- Cloudinary Image Upload
- Image Management

---

#  Folder Structure

```text
headverse_backend
│
├── config
├── controllers
├── middleware
├── models
├── routes
├── utils
├── server.js
└── package.json
```

---

#  Installation

```bash
git clone <backend-repository>

cd headverse_backend

npm install

npm run dev
```

---

#  Environment Variables

Create a `.env` file.

```env
PORT=

NODE_ENV=

CLIENT_URL=

MONGO_URI=

JWT_SECRET=

JWT_EXPIRES_IN=

JWT_COOKIE_EXPIRES_DAYS=

CLOUDINARY_CLOUD_NAME=

CLOUDINARY_API_KEY=

CLOUDINARY_API_SECRET=

RAZORPAY_KEY_ID=

RAZORPAY_KEY_SECRET=

ADMIN_EMAIL=

ADMIN_PASSWORD=

ADMIN_SECURITY_ANSWER=
```

---

#  Deployment

- Backend: Render
- Database: MongoDB Atlas
- Image Storage: Cloudinary
- Payment Gateway: Razorpay

---

#  Security

- JWT Authentication
- Role-Based Authorization
- Password Hashing
- HTTP-Only Cookies
- Express Rate Limiting
- Secure REST APIs

---

#  Author

**Mohd. Waliul Islam**

MCA  | Full Stack MERN Developer
