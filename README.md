# Secure Key Management & Access Control System

## Abstract
This project implements secure generation, storage, rotation, and revocation of cryptographic keys to protect sensitive data. It enforces role-based access control by managing the complete cryptographic key lifecycle.

## Objectives
- To securely generate, store, rotate, and revoke cryptographic keys.
- To control data access using role-based access mechanisms.
- To prevent unauthorized access and protect sensitive information.

## Features Implemented
- **Cryptographic Key Lifecycle Management**: End-to-end functionality to generate, rotate, revoke, and delete AES, RSA, and ECC keys.
- **Dynamic Dashboard**: Real-time monitoring of active keys, rotations, active sessions, and system anomalies.
- **Role-Based Access Control (RBAC) UI**: Interface for managing user roles (Super Admin, Security Auditor, Developer) and fine-grained Attribute-Based Access Control (ABAC) policies.
- **Audit Logging**: Interface for tracking immutable security events, authentications, and policy denials.
- **REST API Backend**: Fast and modern backend built with Python (FastAPI) handling all data logic.

## How to Run the Project
1. Install dependencies: `pip install -r requirements.txt`
2. Run the server: `python main.py`
3. Open a browser and navigate to `http://127.0.0.1:8000/`
