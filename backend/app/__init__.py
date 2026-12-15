from flask import Flask, jsonify
from flask_cors import CORS
from .config import SECRET_KEY
from .database import init_db

# Import Route Blueprints
from .routes.auth import auth_bp
from .routes.medicines import medicines_bp
from .routes.batches import batches_bp
from .routes.suppliers import suppliers_bp
from .routes.sales import sales_bp
from .routes.alerts import alerts_bp
from .routes.prescriptions import prescriptions_bp
from .routes.reports import reports_bp

def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = SECRET_KEY

    # Enable CORS for frontend Vite development
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Initialize SQLite database and seed initial data
    init_db()

    # Register blueprints with /api prefixes
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(medicines_bp, url_prefix='/api/medicines')
    app.register_blueprint(batches_bp, url_prefix='/api/batches')
    app.register_blueprint(suppliers_bp, url_prefix='/api/suppliers')
    app.register_blueprint(sales_bp, url_prefix='/api/sales')
    app.register_blueprint(alerts_bp, url_prefix='/api/alerts')
    app.register_blueprint(prescriptions_bp, url_prefix='/api/prescriptions')
    app.register_blueprint(reports_bp, url_prefix='/api/reports')

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'PharmaPulse Python Backend',
            'currency': 'INR (₹)',
            'version': '2.4.0'
        })

    return app
