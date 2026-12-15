from flask import Blueprint, request, jsonify
from ..database import get_connection
from uuid import uuid4

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip()
    password = data.get('password', '').strip()

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    conn = get_connection()
    user = conn.execute("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email,)).fetchone()
    conn.close()

    if not user:
        return jsonify({'error': 'User not found in system'}), 401

    if user['password'] != password:
        return jsonify({'error': 'Invalid credentials entered'}), 401

    user_dict = dict(user)
    # Remove password from response
    user_dict.pop('password', None)

    return jsonify({
        'message': 'Login successful',
        'user': user_dict
    })

@auth_bp.route('/users', methods=['GET'])
def list_users():
    conn = get_connection()
    users = conn.execute("SELECT id, name, email, role, avatar, shift, password FROM users").fetchall()
    conn.close()
    return jsonify([dict(u) for u in users])

@auth_bp.route('/me', methods=['GET'])
def get_current_user():
    user_id = request.headers.get('X-User-Id')
    if not user_id:
        return jsonify({'error': 'Unauthorized. Please sign in.'}), 401

    conn = get_connection()
    user = conn.execute("SELECT id, name, email, role, avatar, shift FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()

    if not user:
        return jsonify({'error': 'User not found'}), 404

    return jsonify(dict(user))


@auth_bp.route('/users', methods=['POST'])
def create_user():
    """Admin-only: register a new cashier account."""
    # Simple auth check via header
    requester_id = request.headers.get('X-User-Id', '')
    if not requester_id:
        return jsonify({'error': 'Unauthorized'}), 401

    conn = get_connection()
    requester = conn.execute(
        "SELECT role FROM users WHERE id = ?", (requester_id,)
    ).fetchone()

    if not requester or requester['role'] != 'ADMIN':
        conn.close()
        return jsonify({'error': 'Admin access required'}), 403

    data = request.get_json() or {}
    name     = data.get('name', '').strip()
    email    = data.get('email', '').strip()
    password = data.get('password', '').strip()
    shift    = data.get('shift', 'Morning').strip()

    if not name or not email or not password:
        conn.close()
        return jsonify({'error': 'name, email, and password are required'}), 400

    # Check for duplicate email
    existing = conn.execute(
        "SELECT id FROM users WHERE LOWER(email) = LOWER(?)", (email,)
    ).fetchone()
    if existing:
        conn.close()
        return jsonify({'error': 'A user with this email already exists'}), 409

    new_id = f"usr_{uuid4().hex[:8]}"
    conn.execute(
        "INSERT INTO users (id, name, email, password, role, shift) VALUES (?, ?, ?, ?, ?, ?)",
        (new_id, name, email, password, 'CASHIER', shift)
    )
    conn.commit()
    conn.close()

    return jsonify({
        'message': 'Cashier registered successfully',
        'user': {
            'id': new_id,
            'name': name,
            'email': email,
            'role': 'CASHIER',
            'shift': shift,
            'password': password
        }
    }), 201


@auth_bp.route('/users/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Admin-only: remove a cashier account."""
    requester_id = request.headers.get('X-User-Id', '')
    if not requester_id:
        return jsonify({'error': 'Unauthorized'}), 401

    conn = get_connection()
    requester = conn.execute(
        "SELECT role FROM users WHERE id = ?", (requester_id,)
    ).fetchone()

    if not requester or requester['role'] != 'ADMIN':
        conn.close()
        return jsonify({'error': 'Admin access required'}), 403

    target = conn.execute("SELECT role FROM users WHERE id = ?", (user_id,)).fetchone()
    if not target:
        conn.close()
        return jsonify({'error': 'User not found'}), 404
    if target['role'] == 'ADMIN':
        conn.close()
        return jsonify({'error': 'Cannot delete admin account'}), 400

    conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Cashier removed successfully'})
