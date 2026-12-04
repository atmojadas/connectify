from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager


db = SQLAlchemy()
jwt = JWTManager()


def create_app():
    app = Flask(__name__)
    app.config.from_object("app.config.Config")

    db.init_app(app)
    jwt.init_app(app)

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": "http://localhost:5173"
            }
        }
    )

    # Import database models
    from app.models.like import Like
    from app.models.follow import Follow
    from app.models.notification import Notification
    from app.models.saved_post import SavedPost
    from app.models.message import Message

    # Import routes
    from app.routes.health import health_bp
    from app.routes.users import users_bp
    from app.routes.posts import posts_bp
    from app.routes.comments import comments_bp
    from app.routes.likes import likes_bp
    from app.routes.follows import follows_bp
    from app.routes.notifications import notifications_bp
    from app.routes.saved_posts import saved_posts_bp
    from app.routes.explore import explore_bp
    from app.routes.messages import messages_bp

    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(users_bp, url_prefix="/api")
    app.register_blueprint(posts_bp, url_prefix="/api")
    app.register_blueprint(comments_bp, url_prefix="/api")
    app.register_blueprint(likes_bp, url_prefix="/api")
    app.register_blueprint(follows_bp, url_prefix="/api")
    app.register_blueprint(notifications_bp, url_prefix="/api")
    app.register_blueprint(saved_posts_bp, url_prefix="/api")
    app.register_blueprint(explore_bp, url_prefix="/api")
    app.register_blueprint(messages_bp, url_prefix="/api")

    return app