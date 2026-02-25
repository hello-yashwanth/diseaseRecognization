from pymongo import MongoClient
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

# Get MongoDB URI from environment
MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/disease_prediction')

# Initialize MongoDB client
try:
    client = MongoClient(MONGODB_URI)
    # Test the connection
    client.admin.command('ping')
    print("[OK] Successfully connected to MongoDB!")
except Exception as e:
    print(f"[ERROR] Failed to connect to MongoDB: {e}")
    client = None

# Get database
db = client['disease_prediction'] if client is not None else None

# Get collections
users_collection = db['users'] if db is not None else None
predictions_collection = db['predictions'] if db is not None else None

# Export collections
users = users_collection
predictions = predictions_collection
