// Disease Prediction System - JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the application
    initializeApp();
});

// Global variables
let selectedSymptoms = [];
let isLoading = false;

function initializeApp() {
    // Set up event listeners
    setupEventListeners();
    
    // Initialize search functionality
    initializeSymptomSearch();
    
    // Initialize form validation
    initializeFormValidation();
    
    console.log('Disease Prediction System initialized successfully');
}

function setupEventListeners() {
    // Patient name input
    const patientNameInput = document.getElementById('patientName');
    if (patientNameInput) {
        patientNameInput.addEventListener('input', validateForm);
    }

    // Symptom checkboxes
    const symptomCheckboxes = document.querySelectorAll('.symptom-item input[type="checkbox"]');
    symptomCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', handleSymptomSelection);
    });

    // Algorithm buttons
    const algorithmButtons = document.querySelectorAll('.predict-btn');
    algorithmButtons.forEach(button => {
        button.addEventListener('click', function() {
            const algorithm = this.getAttribute('data-algorithm');
            makePrediction(algorithm);
        });
    });

    // Error modal close button
    const closeErrorBtn = document.getElementById('closeError');
    if (closeErrorBtn) {
        closeErrorBtn.addEventListener('click', hideErrorModal);
    }

    // Close modal when clicking outside
    const errorModal = document.getElementById('errorModal');
    if (errorModal) {
        errorModal.addEventListener('click', function(e) {
            if (e.target === this) {
                hideErrorModal();
            }
        });
    }

    // Search input
    const symptomSearch = document.getElementById('symptomSearch');
    if (symptomSearch) {
        symptomSearch.addEventListener('input', filterSymptoms);
    }
}

function initializeSymptomSearch() {
    const searchInput = document.getElementById('symptomSearch');
    const symptomItems = document.querySelectorAll('.symptom-item');
    
    if (!searchInput || !symptomItems.length) return;

    // Add search functionality with debouncing
    let searchTimeout;
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterSymptoms();
        }, 300);
    });
}

function filterSymptoms() {
    const searchTerm = document.getElementById('symptomSearch').value.toLowerCase().trim();
    const symptomItems = document.querySelectorAll('.symptom-item');
    let visibleCount = 0;

    symptomItems.forEach(item => {
        const symptomText = item.querySelector('.symptom-text').textContent.toLowerCase();
        const shouldShow = symptomText.includes(searchTerm);
        
        if (shouldShow) {
            item.style.display = '';
            visibleCount++;
        } else {
            item.style.display = 'none';
        }
    });

    // Add animation for filtered results
    if (searchTerm) {
        setTimeout(() => {
            const visibleItems = Array.from(symptomItems).filter(item => item.style.display !== 'none');
            visibleItems.forEach((item, index) => {
                setTimeout(() => {
                    item.style.animation = 'fadeIn 0.3s ease forwards';
                }, index * 50);
            });
        }, 50);
    }
}

function handleSymptomSelection(event) {
    const checkbox = event.target;
    const symptomValue = checkbox.value;
    const symptomText = symptomValue.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    if (checkbox.checked) {
        // Add symptom to selected list
        if (!selectedSymptoms.includes(symptomValue)) {
            selectedSymptoms.push(symptomValue);
            addSymptomTag(symptomValue, symptomText);
        }
    } else {
        // Remove symptom from selected list
        const index = selectedSymptoms.indexOf(symptomValue);
        if (index > -1) {
            selectedSymptoms.splice(index, 1);
            removeSymptomTag(symptomValue);
        }
    }

    updateSelectedSymptomsDisplay();
    validateForm();
    
    // Add visual feedback
    animateSelection(checkbox.closest('.symptom-item'));
}

function addSymptomTag(symptomValue, symptomText) {
    const selectedList = document.getElementById('selectedList');
    const noSymptomsMsg = selectedList.querySelector('.no-symptoms');
    
    // Remove "no symptoms" message if it exists
    if (noSymptomsMsg) {
        noSymptomsMsg.remove();
    }

    // Create symptom tag
    const tag = document.createElement('div');
    tag.className = 'selected-tag';
    tag.setAttribute('data-symptom', symptomValue);
    tag.innerHTML = `
        <span>${symptomText}</span>
        <button class="remove-btn" onclick="removeSymptomByTag('${symptomValue}')" title="Remove symptom">
            ×
        </button>
    `;

    selectedList.appendChild(tag);
    
    // Animate the tag appearance
    setTimeout(() => {
        tag.style.animation = 'slideIn 0.3s ease forwards';
    }, 50);
}

function removeSymptomTag(symptomValue) {
    const tag = document.querySelector(`.selected-tag[data-symptom="${symptomValue}"]`);
    if (tag) {
        tag.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => {
            tag.remove();
            updateSelectedSymptomsDisplay();
        }, 300);
    }
}

function removeSymptomByTag(symptomValue) {
    // Uncheck the corresponding checkbox
    const checkbox = document.querySelector(`input[value="${symptomValue}"]`);
    if (checkbox) {
        checkbox.checked = false;
    }
    
    // Remove from selected symptoms array
    const index = selectedSymptoms.indexOf(symptomValue);
    if (index > -1) {
        selectedSymptoms.splice(index, 1);
    }
    
    removeSymptomTag(symptomValue);
    validateForm();
}

function updateSelectedSymptomsDisplay() {
    const selectedList = document.getElementById('selectedList');
    
    if (selectedSymptoms.length === 0) {
        // Show "no symptoms" message if list is empty
        if (!selectedList.querySelector('.no-symptoms')) {
            const noSymptomsMsg = document.createElement('p');
            noSymptomsMsg.className = 'no-symptoms';
            noSymptomsMsg.textContent = 'No symptoms selected';
            selectedList.appendChild(noSymptomsMsg);
        }
    }
}

function animateSelection(symptomItem) {
    // Add pulse animation to selected item
    symptomItem.style.transform = 'scale(1.05)';
    setTimeout(() => {
        symptomItem.style.transform = '';
    }, 200);
}

function initializeFormValidation() {
    // Real-time form validation
    const form = document.querySelector('form');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            if (validateForm()) {
                // Form is valid, proceed with prediction
                console.log('Form is valid');
            }
        });
    }
}

function validateForm() {
    const patientName = document.getElementById('patientName').value.trim();
    const algorithmButtons = document.querySelectorAll('.predict-btn');
    
    const isValid = patientName.length > 0 && selectedSymptoms.length >= 2;
    
    // Enable/disable algorithm buttons based on form validity
    algorithmButtons.forEach(button => {
        button.disabled = !isValid;
        if (isValid) {
            button.classList.remove('disabled');
        } else {
            button.classList.add('disabled');
        }
    });
    
    // Update visual feedback
    updateFormValidationUI(isValid);
    
    return isValid;
}

function updateFormValidationUI(isValid) {
    const patientNameInput = document.getElementById('patientName');
    const selectedSymptomsSection = document.getElementById('selectedSymptoms');
    
    // Update patient name input styling
    if (patientNameInput.value.trim()) {
        patientNameInput.style.borderColor = '#38a169';
    } else {
        patientNameInput.style.borderColor = '#e2e8f0';
    }
    
    // Update selected symptoms section styling
    if (selectedSymptoms.length >= 2) {
        selectedSymptomsSection.style.borderLeftColor = '#38a169';
    } else if (selectedSymptoms.length === 1) {
        selectedSymptomsSection.style.borderLeftColor = '#ed8936';
    } else {
        selectedSymptomsSection.style.borderLeftColor = '#667eea';
    }
}

async function makePrediction(algorithm) {
    if (isLoading) return;
    
    // Validate form before making prediction
    if (!validateForm()) {
        const patientName = document.getElementById('patientName').value.trim();
        
        if (!patientName) {
            showErrorModal('Please enter the patient name before making a prediction.');
            return;
        }
        
        if (selectedSymptoms.length < 2) {
            showErrorModal('Please select at least 2 symptoms before making a prediction.');
            return;
        }
    }
    
    // Prepare prediction data
    const predictionData = {
        name: document.getElementById('patientName').value.trim(),
        symptoms: selectedSymptoms,
        algorithm: algorithm
    };
    
    // Show loading overlay
    showLoadingOverlay();
    isLoading = true;
    
    try {
        // Make API call
        const response = await fetch('/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(predictionData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Display successful prediction results
            displayPredictionResults(result);
            
            // Smooth scroll to results
            setTimeout(() => {
                document.getElementById('results').scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }, 500);
            
        } else {
            // Handle error response
            showErrorModal(result.error || 'An error occurred during prediction.');
        }
        
    } catch (error) {
        console.error('Prediction error:', error);
        showErrorModal('Failed to connect to the prediction service. Please check your internet connection and try again.');
        
    } finally {
        // Hide loading overlay
        hideLoadingOverlay();
        isLoading = false;
    }
}

function displayPredictionResults(result) {
    // Show results section
    const resultsSection = document.getElementById('results');
    resultsSection.classList.remove('hidden');
    
    // Populate result data
    document.getElementById('predictedDisease').textContent = result.prediction;
    document.getElementById('algorithmUsed').textContent = result.algorithm;
    document.getElementById('accuracy').textContent = `${result.accuracy}%`;
    
    // Display selected symptoms in results
    const resultSymptomsContainer = document.getElementById('resultSymptoms');
    resultSymptomsContainer.innerHTML = '';
    
    result.symptoms.forEach(symptom => {
        const symptomSpan = document.createElement('span');
        symptomSpan.className = 'result-symptom';
        symptomSpan.textContent = symptom.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        resultSymptomsContainer.appendChild(symptomSpan);
    });
    
    // Add success animation
    resultsSection.style.animation = 'slideInUp 0.6s ease forwards';
    
    // Add confetti effect for successful prediction
    if (result.prediction && result.prediction !== 'Not Found') {
        showSuccessAnimation();
    }
    
    // Store prediction in local storage for quick access
    storePredictionLocally(result);
}

function storePredictionLocally(result) {
    try {
        const predictions = JSON.parse(localStorage.getItem('recent_predictions') || '[]');
        
        const newPrediction = {
            ...result,
            timestamp: new Date().toISOString(),
            patientName: document.getElementById('patientName').value.trim()
        };
        
        predictions.unshift(newPrediction);
        
        // Keep only last 10 predictions
        if (predictions.length > 10) {
            predictions.splice(10);
        }
        
        localStorage.setItem('recent_predictions', JSON.stringify(predictions));
    } catch (error) {
        console.warn('Could not store prediction locally:', error);
    }
}

function showSuccessAnimation() {
    // Create and show success indicator
    const successIndicator = document.createElement('div');
    successIndicator.className = 'success-animation';
    successIndicator.innerHTML = '<i class="fas fa-check-circle"></i>';
    successIndicator.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #38a169;
        color: white;
        padding: 20px;
        border-radius: 50%;
        font-size: 2rem;
        z-index: 1002;
        animation: successPulse 1s ease;
    `;
    
    document.body.appendChild(successIndicator);
    
    // Remove after animation
    setTimeout(() => {
        successIndicator.remove();
    }, 1000);
}

function showLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.style.animation = 'fadeIn 0.3s ease forwards';
    }
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => {
            overlay.classList.add('hidden');
        }, 300);
    }
}

function showErrorModal(message) {
    const modal = document.getElementById('errorModal');
    const errorMessage = document.getElementById('errorMessage');
    
    if (modal && errorMessage) {
        errorMessage.textContent = message;
        modal.classList.remove('hidden');
        modal.style.animation = 'fadeIn 0.3s ease forwards';
        
        // Focus on close button for accessibility
        setTimeout(() => {
            document.getElementById('closeError').focus();
        }, 300);
    }
}

function hideErrorModal() {
    const modal = document.getElementById('errorModal');
    if (modal) {
        modal.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }
}

// Utility functions
function resetForm() {
    // Reset patient name
    document.getElementById('patientName').value = '';
    
    // Uncheck all symptom checkboxes
    const checkboxes = document.querySelectorAll('.symptom-item input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Clear selected symptoms
    selectedSymptoms = [];
    
    // Reset selected symptoms display
    const selectedList = document.getElementById('selectedList');
    selectedList.innerHTML = '<p class="no-symptoms">No symptoms selected</p>';
    
    // Hide results
    document.getElementById('results').classList.add('hidden');
    
    // Reset search
    document.getElementById('symptomSearch').value = '';
    filterSymptoms();
    
    // Revalidate form
    validateForm();
    
    console.log('Form reset successfully');
}

function exportResults() {
    const results = document.getElementById('results');
    if (!results || results.classList.contains('hidden')) {
        showErrorModal('No prediction results to export. Please make a prediction first.');
        return;
    }
    
    // Get current prediction data
    const predictionData = {
        patient: document.getElementById('patientName').value,
        disease: document.getElementById('predictedDisease').textContent,
        algorithm: document.getElementById('algorithmUsed').textContent,
        accuracy: document.getElementById('accuracy').textContent,
        symptoms: selectedSymptoms.join(', '),
        date: new Date().toLocaleString()
    };
    
    // Create CSV content
    const csvContent = [
        ['Patient Name', 'Predicted Disease', 'Algorithm', 'Accuracy', 'Symptoms', 'Date'],
        [
            predictionData.patient,
            predictionData.disease,
            predictionData.algorithm,
            predictionData.accuracy,
            predictionData.symptoms,
            predictionData.date
        ]
    ].map(row => row.map(field => `"${field}"`).join(',')).join('\n');
    
    // Download CSV
    downloadFile(csvContent, `prediction_${predictionData.patient}_${Date.now()}.csv`, 'text/csv');
}

function downloadFile(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + R to reset form
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        resetForm();
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        hideErrorModal();
        hideLoadingOverlay();
    }
    
    // Ctrl/Cmd + Enter to make prediction with first algorithm
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const firstAlgorithmBtn = document.querySelector('.predict-btn:not(:disabled)');
        if (firstAlgorithmBtn) {
            firstAlgorithmBtn.click();
        }
    }
});

// Add CSS animations dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
    
    @keyframes slideOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(-20px);
        }
    }
    
    @keyframes successPulse {
        0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0; }
        50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
        100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
    }
    
    .predict-btn.disabled {
        opacity: 0.6;
        cursor: not-allowed;
        transform: none !important;
    }
    
    .predict-btn.disabled:hover {
        transform: none !important;
        background: white !important;
        border-color: #e2e8f0 !important;
    }
    
    .predict-btn.disabled:hover span,
    .predict-btn.disabled:hover small {
        color: #4a5568 !important;
    }
`;
document.head.appendChild(style);

// Initialize tooltips and accessibility features
function initializeAccessibility() {
    // Add ARIA labels to interactive elements
    const algorithmButtons = document.querySelectorAll('.predict-btn');
    algorithmButtons.forEach(button => {
        const algorithm = button.getAttribute('data-algorithm');
        button.setAttribute('aria-label', `Predict disease using ${algorithm} algorithm`);
    });
    
    // Add role attributes
    const symptomsGrid = document.getElementById('symptomsGrid');
    if (symptomsGrid) {
        symptomsGrid.setAttribute('role', 'group');
        symptomsGrid.setAttribute('aria-label', 'Symptom selection');
    }
    
    // Announce predictions to screen readers
    const resultsSection = document.getElementById('results');
    if (resultsSection) {
        resultsSection.setAttribute('role', 'region');
        resultsSection.setAttribute('aria-label', 'Prediction results');
        resultsSection.setAttribute('aria-live', 'polite');
    }
}

// Call accessibility initialization
initializeAccessibility();

// Service worker registration for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        // You can uncomment this if you want to add offline functionality
        // navigator.serviceWorker.register('/sw.js')
        //     .then(function(registration) {
        //         console.log('SW registered: ', registration);
        //     })
        //     .catch(function(registrationError) {
        //         console.log('SW registration failed: ', registrationError);
        //     });
    });
}

// Export functions for global access
window.DiseasePredictionSystem = {
    resetForm,
    exportResults,
    makePrediction,
    removeSymptomByTag
};

console.log('Disease Prediction System JavaScript loaded successfully');