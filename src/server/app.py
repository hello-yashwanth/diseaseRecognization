from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import pickle
import re
import os
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from datetime import datetime
from db import users, predictions


# -----------------------------
# Load Dataset
# -----------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TRAINING_CSV_PATH = os.path.join(BASE_DIR, 'Training.csv')
MODEL_PATH = os.path.join(BASE_DIR, 'Multiple_disease_prediction_rf.pkl')
MODEL_COMPAT_PATH = os.path.join(BASE_DIR, 'Multiple_disease_prediction_rf_py312.pkl')

data = pd.read_csv(TRAINING_CSV_PATH)

# Drop unwanted column
if 'Unnamed: 133' in data.columns:
    data.drop(['Unnamed: 133'], axis=1, inplace=True)

# Disease mapping
dict1 = {
    'Fungal infection':0,'Allergy':1,'GERD':2,'Chronic cholestasis':3,
    'Drug Reaction':4,'Peptic ulcer diseae':5,'AIDS':6,'Diabetes ':7,
    'Gastroenteritis':8,'Bronchial Asthma':9,'Hypertension ':10,'Migraine':11,
    'Cervical spondylosis':12,'Paralysis (brain hemorrhage)':13,'Jaundice':14,
    'Malaria':15,'Chicken pox':16,'Dengue':17,'Typhoid':18,'hepatitis A':19,
    'Hepatitis B':20,'Hepatitis C':21,'Hepatitis D':22,'Hepatitis E':23,
    'Alcoholic hepatitis':24,'Tuberculosis':25,'Common Cold':26,
    'Pneumonia':27,'Dimorphic hemmorhoids(piles)':28,'Heart attack':29,
    'Varicose veins':30,'Hypothyroidism':31,'Hyperthyroidism':32,
    'Hypoglycemia':33,'Osteoarthristis':34,'Arthritis':35,
    '(vertigo) Paroymsal  Positional Vertigo':36,'Acne':37,
    'Urinary tract infection':38,'Psoriasis':39,'Impetigo':40
}

X = data.iloc[:, :-1].values

# Encode target labels safely (prevents sklearn "continuous/unknown" label errors)
_prognosis_raw = data.iloc[:, -1].astype(str)
_mapped = _prognosis_raw.map(dict1)

if _mapped.isna().any():
    # Fallback if dataset contains labels not present in dict1
    _label_encoder = LabelEncoder()
    Y = _label_encoder.fit_transform(_prognosis_raw).astype(int)
    predict_ans = {i: label for i, label in enumerate(_label_encoder.classes_)}
else:
    Y = _mapped.astype(int).values
    # Reverse disease mapping
    predict_ans = {v: k for k, v in dict1.items()}

x_train, x_dev, y_train, y_dev = train_test_split(
    X, Y, test_size=0.3, random_state=42
)

def load_or_train_model():
    # 1) Try load original pickle (may fail on newer sklearn / py3.12)
    try:
        with open(MODEL_PATH, 'rb') as f:
            return pickle.load(f)
    except Exception as e:
        print("Model load failed, will try fallback. Reason:", str(e))

    # 2) Try load a previously re-saved compatible pickle
    try:
        with open(MODEL_COMPAT_PATH, 'rb') as f:
            return pickle.load(f)
    except Exception:
        pass

    # 3) Train a new compatible model using current sklearn
    print("Training a new model for this environment...")
    clf = RandomForestClassifier(
        n_estimators=200,
        random_state=42,
        n_jobs=-1
    )
    clf.fit(x_train, y_train)

    try:
        with open(MODEL_COMPAT_PATH, 'wb') as f:
            pickle.dump(clf, f)
        print("Saved compatible model to:", MODEL_COMPAT_PATH)
    except Exception as save_err:
        print("Warning: could not save compatible model:", str(save_err))

    return clf


# Load trained model (or train if incompatible)
model = load_or_train_model()

# -----------------------------
# Flask App Setup
# -----------------------------
app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# -----------------------------
# Column Mapping
# -----------------------------
columns_dict = {col: idx for idx, col in enumerate(data.columns[:-1])}

# Reverse disease mapping
# predict_ans is set above based on encoding strategy

# -----------------------------
# Test Recommendations
# -----------------------------
test_recommendations = {
    "Fungal infection": [
        "Skin Scraping Test",
        "Fungal Culture",
        "Microscopic Examination"
    ],
    "Allergy": [
        "Allergy Skin Test",
        "Blood IgE Test"
    ],
    "GERD": [
        "Upper Endoscopy",
        "pH Monitoring Test"
    ],
    "Diabetes ": [
        "Fasting Blood Sugar Test",
        "HbA1c Test",
        "Glucose Tolerance Test"
    ],
    "Hypertension ": [
        "Blood Pressure Monitoring",
        "ECG",
        "Kidney Function Test"
    ],
    "Malaria": [
        "Peripheral Blood Smear",
        "Rapid Diagnostic Test (RDT)"
    ],
    "Dengue": [
        "NS1 Antigen Test",
        "Dengue IgM/IgG Test"
    ],
    "Typhoid": [
        "Widal Test",
        "Blood Culture"
    ],
    "Common Cold": [
        "Physical Examination",
        "CBC Test (if severe)"
    ],
    "Pneumonia": [
        "Chest X-Ray",
        "Sputum Culture",
        "Blood Test"
    ]
}


# -----------------------------
# Helper Function
# -----------------------------
def generate_input(selected_options):
    n_features = model.n_features_in_
    new_input = np.zeros((1, n_features))

    for option in selected_options:
        if option in columns_dict:
            index = columns_dict[option]
            if index < n_features:
                new_input[0][index] = 1

    return new_input


def validate_email(email):
    if not email:
        return "Email is required"

    e = email.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", e):
        return "Invalid email address"

    domain = e.split("@", 1)[1]
    common_domain_fixes = {
        "gmil.com": "gmail.com",
        "gmai.com": "gmail.com",
        "gmal.com": "gmail.com",
        "gmaill.com": "gmail.com",
        "hotnail.com": "hotmail.com",
        "yaho.com": "yahoo.com",
    }
    if domain in common_domain_fixes:
        return f"Email domain looks wrong. Did you mean {common_domain_fixes[domain]}?"

    return None




# -----------------------------
# Routes
# -----------------------------

@app.route('/')
def home():
    return "Disease Prediction API Running 🚀"


@app.route('/predict', methods=['POST'])
def predict_disease():
    try:
        data_json = request.get_json()
        print("Incoming JSON:", data_json)

        selected_options = data_json.get("options", [])
        print("Selected:", selected_options)

        new_input = generate_input(selected_options)
        prediction = model.predict(new_input)

        disease = predict_ans[prediction[0]]
        print("Predicted disease:", disease)

        recommended_tests = test_recommendations.get(
            disease,
            ["Consult a doctor for further testing"]
        )

        return jsonify({
            "disease": disease,
            "tests": recommended_tests
        })

    except Exception as e:
        print("FULL ERROR:", str(e))
        return jsonify({"error": str(e)}), 500



# -----------------------------
# Authentication
# -----------------------------

@app.route('/api/signup', methods=['POST'])
def signup():
    try:
        data_json = request.get_json()
        username = data_json.get('username')
        email = data_json.get('email')
        password = data_json.get('password')

        if not username or not email or not password:
            return jsonify({'error': 'All fields required'}), 400

        email_issue = validate_email(email)
        if email_issue:
            return jsonify({'error': email_issue}), 400

        if users.find_one({'username': username}):
            return jsonify({'error': 'Username already exists'}), 400

        new_user = {
            'username': username,
            'email': email.strip().lower(),
            'password': password,
            'created_at': datetime.now()
        }

        result = users.insert_one(new_user)

        return jsonify({
            'message': 'User created successfully',
            'userId': str(result.inserted_id),
            'username': username
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/login', methods=['POST'])
def login():
    try:
        data_json = request.get_json()
        username = data_json.get('username')
        password = data_json.get('password')

        user = users.find_one({'username': username, 'password': password})

        if not user:
            return jsonify({'error': 'Invalid username or password'}), 401

        return jsonify({
            'message': 'Login successful',
            'userId': str(user['_id']),
            'username': user['username']
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


# -----------------------------
# Save Predictions
# -----------------------------

@app.route('/api/predictions', methods=['POST'])
def save_prediction():
    try:
        data_json = request.get_json()
        prediction = {
            'userId': data_json.get('userId'),
            'result': data_json.get('result'),
            'symptoms': data_json.get('symptoms'),
            'time': datetime.now().strftime("%d/%m/%Y %H:%M:%S"),
            'created_at': datetime.now()
        }

        result = predictions.insert_one(prediction)

        return jsonify({
            'message': 'Prediction saved',
            'predictionId': str(result.inserted_id)
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/predictions/<user_id>', methods=['GET'])
def get_predictions(user_id):
    try:
        user_predictions = list(
            predictions.find({'userId': user_id}).sort('created_at', -1)
        )

        for pred in user_predictions:
            pred['_id'] = str(pred['_id'])

        return jsonify(user_predictions), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


# -----------------------------
# Run Server
# -----------------------------
if __name__ == '__main__':
    app.run(debug=True, port=8080)
