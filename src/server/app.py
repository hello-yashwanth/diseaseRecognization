from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import pickle
from sklearn.model_selection import train_test_split
from datetime import datetime
from db import users, predictions


# -----------------------------
# Load Dataset
# -----------------------------
data = pd.read_csv('./Training.csv')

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

data.replace({'prognosis': dict1}, inplace=True)

X = data.iloc[:, :-1].values
Y = data.iloc[:, -1].values

x_train, x_dev, y_train, y_dev = train_test_split(
    X, Y, test_size=0.3, random_state=42
)

# Load trained model
model = pickle.load(open('./Multiple_disease_prediction_rf.pkl', 'rb'))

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
predict_ans = {v: k for k, v in dict1.items()}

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

        if users.find_one({'username': username}):
            return jsonify({'error': 'Username already exists'}), 400

        new_user = {
            'username': username,
            'email': email,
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
