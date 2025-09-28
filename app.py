from flask import Flask, render_template, request, jsonify
import pandas as pd
import numpy as np
from sklearn import tree
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)

# List of symptoms
SYMPTOMS = [
    'back_pain', 'constipation', 'abdominal_pain', 'diarrhoea', 'mild_fever', 'yellow_urine',
    'yellowing_of_eyes', 'acute_liver_failure', 'fluid_overload', 'swelling_of_stomach',
    'swelled_lymph_nodes', 'malaise', 'blurred_and_distorted_vision', 'phlegm', 'throat_irritation',
    'redness_of_eyes', 'sinus_pressure', 'runny_nose', 'congestion', 'chest_pain', 'weakness_in_limbs',
    'fast_heart_rate', 'pain_during_bowel_movements', 'pain_in_anal_region', 'bloody_stool',
    'irritation_in_anus', 'neck_pain', 'dizziness', 'cramps', 'bruising', 'obesity', 'swollen_legs',
    'swollen_blood_vessels', 'puffy_face_and_eyes', 'enlarged_thyroid', 'brittle_nails',
    'swollen_extremeties', 'excessive_hunger', 'extra_marital_contacts', 'drying_and_tingling_lips',
    'slurred_speech', 'knee_pain', 'hip_joint_pain', 'muscle_weakness', 'stiff_neck', 'swelling_joints',
    'movement_stiffness', 'spinning_movements', 'loss_of_balance', 'unsteadiness',
    'weakness_of_one_body_side', 'loss_of_smell', 'bladder_discomfort', 'foul_smell_of urine',
    'continuous_feel_of_urine', 'passage_of_gases', 'internal_itching', 'toxic_look_(typhos)',
    'depression', 'irritability', 'muscle_pain', 'altered_sensorium', 'red_spots_over_body', 'belly_pain',
    'abnormal_menstruation', 'dischromic _patches', 'watering_from_eyes', 'increased_appetite', 'polyuria', 
    'family_history', 'mucoid_sputum', 'rusty_sputum', 'lack_of_concentration', 'visual_disturbances', 
    'receiving_blood_transfusion', 'receiving_unsterile_injections', 'coma', 'stomach_bleeding', 
    'distention_of_abdomen', 'history_of_alcohol_consumption', 'fluid_overload', 'blood_in_sputum', 
    'prominent_veins_on_calf', 'palpitations', 'painful_walking', 'pus_filled_pimples', 'blackheads', 
    'scurring', 'skin_peeling', 'silver_like_dusting', 'small_dents_in_nails', 'inflammatory_nails', 
    'blister', 'red_sore_around_nose', 'yellow_crust_ooze'
]

# List of diseases
DISEASES = [
    'Fungal infection', 'Allergy', 'GERD', 'Chronic cholestasis',
    'Drug Reaction', 'Peptic ulcer diseae', 'AIDS', 'Diabetes ',
    'Gastroenteritis', 'Bronchial Asthma', 'Hypertension ', 'Migraine',
    'Cervical spondylosis', 'Paralysis (brain hemorrhage)', 'Jaundice',
    'Malaria', 'Chicken pox', 'Dengue', 'Typhoid', 'hepatitis A',
    'Hepatitis B', 'Hepatitis C', 'Hepatitis D', 'Hepatitis E',
    'Alcoholic hepatitis', 'Tuberculosis', 'Common Cold', 'Pneumonia',
    'Dimorphic hemmorhoids(piles)', 'Heart attack', 'Varicose veins',
    'Hypothyroidism', 'Hyperthyroidism', 'Hypoglycemia',
    'Osteoarthristis', 'Arthritis',
    '(vertigo) Paroymsal  Positional Vertigo', 'Acne',
    'Urinary tract infection', 'Psoriasis', 'Impetigo'
]

# Global variables for models and data
X_train = None
y_train = None
X_test = None
y_test = None

def load_data():
    """Load and preprocess the training and testing data"""
    global X_train, y_train, X_test, y_test
    
    try:
        # Load training data
        if not os.path.exists("training.csv"):
            print("Error: training.csv file not found!")
            return False
            
        df_train = pd.read_csv("training.csv")
        
        # Create disease mapping
        disease_mapping = {disease: idx for idx, disease in enumerate(DISEASES)}
        df_train_copy = df_train.copy()
        df_train_copy.replace({'prognosis': disease_mapping}, inplace=True)
        
        # Verify all symptoms are in the training data
        missing_symptoms = [s for s in SYMPTOMS if s not in df_train_copy.columns]
        if missing_symptoms:
            print(f"Warning: Missing symptoms in training data: {missing_symptoms}")
            # Create columns for missing symptoms with zeros
            for symptom in missing_symptoms:
                df_train_copy[symptom] = 0
        
        X_train = df_train_copy[SYMPTOMS]
        y_train = df_train_copy["prognosis"]
        
        # Load testing data
        if os.path.exists("testing.csv"):
            df_test = pd.read_csv("testing.csv")
            df_test_copy = df_test.copy()
            df_test_copy.replace({'prognosis': disease_mapping}, inplace=True)
            
            # Handle missing symptoms in test data
            for symptom in missing_symptoms:
                if symptom not in df_test_copy.columns:
                    df_test_copy[symptom] = 0
            
            X_test = df_test_copy[SYMPTOMS]
            y_test = df_test_copy["prognosis"]
        else:
            print("Warning: testing.csv not found, using training data for testing")
            X_test = X_train
            y_test = y_train
        
        print(f"Data loaded successfully!")
        print(f"Training data shape: {X_train.shape}")
        print(f"Testing data shape: {X_test.shape}")
        return True
        
    except Exception as e:
        print(f"Error loading data: {e}")
        return False

def create_symptom_vector(selected_symptoms):
    """Create a binary vector for selected symptoms"""
    symptom_vector = [0] * len(SYMPTOMS)
    for symptom in selected_symptoms:
        if symptom in SYMPTOMS:
            symptom_vector[SYMPTOMS.index(symptom)] = 1
    return [symptom_vector]

def save_to_database(name, symptoms, prediction, algorithm):
    """Save prediction to database"""
    try:
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        
        table_name = algorithm.replace(' ', '')
        c.execute(f'''CREATE TABLE IF NOT EXISTS {table_name}
                     (Name TEXT, Symptoms TEXT, Disease TEXT, Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP)''')
        
        symptoms_str = ', '.join(symptoms)
        c.execute(f"INSERT INTO {table_name} (Name, Symptoms, Disease) VALUES (?, ?, ?)",
                 (name, symptoms_str, prediction))
        
        conn.commit()
        c.close()
        conn.close()
        return True
    except Exception as e:
        print(f"Database error: {e}")
        return False

@app.route('/')
def index():
    """Render the main page"""
    return render_template('index.html', symptoms=sorted(SYMPTOMS))

@app.route('/predict', methods=['POST'])
def predict():
    """Handle prediction requests"""
    try:
        data = request.get_json()
        name = data.get('name', '').strip()
        selected_symptoms = data.get('symptoms', [])
        algorithm = data.get('algorithm', 'Decision Tree')
        
        # Validation
        if not name:
            return jsonify({'error': 'Please enter patient name'}), 400
        
        if len(selected_symptoms) < 2:
            return jsonify({'error': 'Please select at least 2 symptoms'}), 400
        
        # Validate symptoms
        invalid_symptoms = [s for s in selected_symptoms if s not in SYMPTOMS]
        if invalid_symptoms:
            return jsonify({'error': f'Invalid symptoms: {invalid_symptoms}'}), 400
        
        # Create symptom vector
        symptom_vector = create_symptom_vector(selected_symptoms)
        
        # Initialize prediction and accuracy
        prediction = "Not Found"
        accuracy = 0
        
        try:
            # Train and predict based on selected algorithm
            if algorithm == 'Decision Tree':
                clf = tree.DecisionTreeClassifier(random_state=42)
                clf = clf.fit(X_train, y_train)
                y_pred = clf.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)
                prediction_idx = clf.predict(symptom_vector)[0]
                
            elif algorithm == 'Random Forest':
                clf = RandomForestClassifier(n_estimators=100, random_state=42)
                clf = clf.fit(X_train, np.ravel(y_train))
                y_pred = clf.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)
                prediction_idx = clf.predict(symptom_vector)[0]
                
            elif algorithm == 'KNN':
                clf = KNeighborsClassifier(n_neighbors=5, metric='minkowski', p=2)
                clf = clf.fit(X_train, np.ravel(y_train))
                y_pred = clf.predict(X_test)
                accuracy = accuracy_score(y_test, y_pred)
                prediction_idx = clf.predict(symptom_vector)[0]
            else:
                return jsonify({'error': 'Invalid algorithm specified'}), 400
            
            # Get disease name from prediction index
            if 0 <= prediction_idx < len(DISEASES):
                prediction = DISEASES[int(prediction_idx)]
            
        except Exception as model_error:
            print(f"Model prediction error: {model_error}")
            return jsonify({'error': 'Error during prediction. Please try again.'}), 500
        
        # Save to database
        save_to_database(name, selected_symptoms, prediction, algorithm)
        
        return jsonify({
            'prediction': prediction,
            'accuracy': round(accuracy * 100, 2),
            'algorithm': algorithm,
            'symptoms': selected_symptoms,
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        })
        
    except Exception as e:
        print(f"Prediction endpoint error: {e}")
        return jsonify({'error': 'Internal server error. Please try again.'}), 500

@app.route('/history')
def history():
    """Show prediction history"""
    try:
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        
        # Get data from all tables
        tables = ['DecisionTree', 'RandomForest', 'KNN']
        all_records = []
        
        for table in tables:
            try:
                c.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{table}'")
                if c.fetchone():
                    c.execute(f"SELECT * FROM {table} ORDER BY Timestamp DESC LIMIT 20")
                    records = c.fetchall()
                    for record in records:
                        all_records.append({
                            'algorithm': table,
                            'name': record[0] if len(record) > 0 else 'Unknown',
                            'symptoms': record[1] if len(record) > 1 else 'N/A',
                            'disease': record[2] if len(record) > 2 else 'N/A',
                            'timestamp': record[3] if len(record) > 3 else 'N/A'
                        })
            except sqlite3.Error as table_error:
                print(f"Error reading table {table}: {table_error}")
                continue
        
        c.close()
        conn.close()
        
        # Sort all records by timestamp (newest first)
        all_records.sort(key=lambda x: x['timestamp'] if x['timestamp'] != 'N/A' else '', reverse=True)
        
        return render_template('history.html', records=all_records[:30])  # Limit to 30 most recent
        
    except Exception as e:
        print(f"History endpoint error: {e}")
        return render_template('history.html', records=[], error=str(e))

@app.route('/api/stats')
def get_stats():
    """Get statistics about predictions"""
    try:
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        
        stats = {
            'total_predictions': 0,
            'unique_patients': set(),
            'algorithms_used': set(),
            'common_diseases': {}
        }
        
        tables = ['DecisionTree', 'RandomForest', 'KNN']
        
        for table in tables:
            try:
                c.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{table}'")
                if c.fetchone():
                    c.execute(f"SELECT Name, Disease FROM {table}")
                    records = c.fetchall()
                    
                    stats['total_predictions'] += len(records)
                    stats['algorithms_used'].add(table)
                    
                    for record in records:
                        if len(record) >= 2:
                            stats['unique_patients'].add(record[0])
                            disease = record[1]
                            stats['common_diseases'][disease] = stats['common_diseases'].get(disease, 0) + 1
            except sqlite3.Error:
                continue
        
        c.close()
        conn.close()
        
        # Convert sets to counts
        stats['unique_patients'] = len(stats['unique_patients'])
        stats['algorithms_used'] = len(stats['algorithms_used'])
        
        return jsonify(stats)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'data_loaded': X_train is not None,
        'timestamp': datetime.now().isoformat()
    })

@app.errorhandler(404)
def not_found_error(error):
    return render_template('index.html', symptoms=sorted(SYMPTOMS)), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("Starting Disease Prediction System...")
    print("=" * 50)
    
    # Load data on startup
    if load_data():
        print("✓ Data loaded successfully!")
        print(f"✓ Training data shape: {X_train.shape}")
        print(f"✓ Testing data shape: {X_test.shape}")
        print(f"✓ Number of diseases: {len(DISEASES)}")
        print(f"✓ Number of symptoms: {len(SYMPTOMS)}")
        print("=" * 50)
        print("🌐 Starting Flask web server...")
        print("📊 Disease Prediction System is ready!")
        print("🔗 Open your browser and go to: http://localhost:5000")
        print("=" * 50)
        
        # Run Flask app
        app.run(debug=True, host='0.0.0.0', port=5000)
        
    else:
        print("❌ Failed to load data!")
        print("📋 Please ensure training.csv and testing.csv files exist in the project directory.")
        print("📋 Check the file formats and column names.")
        print("=" * 50)