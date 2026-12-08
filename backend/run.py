import os
from dotenv import load_dotenv

load_dotenv()

from app import create_app
from app.config import Config

app = create_app(Config)

if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "0.0.0.0")
    # On macOS, port 5000 is occupied by ControlCenter (AirPlay Receiver), so port 5001 is the standard Mac dev port
    port = int(os.getenv("FLASK_PORT", "5001"))
    debug = os.getenv("FLASK_DEBUG", "True").lower() in ("true", "1")
    
    print(f"Starting Smart Parking API server on http://{host}:{port}")
    print(f"Base REST API URL: http://{host}:{port}/api/v1")
    app.run(host=host, port=port, debug=debug)
