// Get references to all necessary HTML elements
const recordBtn = document.getElementById('record-btn');
const statusText = document.getElementById('status-text');
const userTextDisplay = document.getElementById('user-text');
const tomTextDisplay = document.getElementById('tom-text');
const tomDefaultImg = document.getElementById('tom-default');
const tomSpeakingImg = document.getElementById('tom-speaking');
const languageSelect = document.getElementById('language');

// Check for browser compatibility
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const SpeechSynthesis = window.speechSynthesis;

if (!SpeechRecognition || !SpeechSynthesis) {
    statusText.textContent = "Your browser does not support the Web Speech API. Try Chrome or Firefox.";
    recordBtn.disabled = true;
} else {
    // Initialize the speech recognition and synthesis objects
    const recognition = new SpeechRecognition();
    const synth = window.speechSynthesis;
    let selectedLanguage = languageSelect.value;
    
    // Set recognition properties
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = selectedLanguage;

    // Update language when dropdown changes
    languageSelect.addEventListener('change', () => {
        selectedLanguage = languageSelect.value;
        recognition.lang = selectedLanguage;
        statusText.textContent = `Language set to ${languageSelect.options[languageSelect.selectedIndex].text}.`;
    });

    // Start the conversational loop on button click
    recordBtn.addEventListener('click', () => {
        // Disable the button to prevent multiple starts
        recordBtn.disabled = true;
        // Start the continuous listening loop
        startListening();
    });

    // Function to start the listening process
    function startListening() {
        statusText.textContent = "Listening";
        statusText.classList.add('listening-dot');
        userTextDisplay.textContent = "";
        tomTextDisplay.textContent = "";
        recognition.start();
    }

    // This event fires when the speech service is listening
    recognition.onstart = () => {
        console.log('Recognition started...');
    };

    // This is the core event for a human-like flow.
    // It automatically triggers when the user stops speaking.
    recognition.onspeechend = () => {
        console.log('Speech has ended. Processing...');
        recognition.stop();
    };

    // When a speech recognition result is received
    recognition.onresult = async (event) => {
        const userSpokenText = event.results[0][0].transcript;
        userTextDisplay.textContent = `You said: "${userSpokenText}"`;
        statusText.textContent = "Thinking...";
        statusText.classList.remove('listening-dot');

        const englishText = await translateText(userSpokenText, 'en');

        const aiResponse = getTomResponse(englishText);
        
        const translatedResponse = await translateText(aiResponse, selectedLanguage.substring(0, 2));

        tomTextDisplay.textContent = `Tom says: "${translatedResponse}"`;
        speakResponse(translatedResponse, selectedLanguage);
    };

    // Handle errors
    recognition.onerror = (event) => {
        if (event.error === 'no-speech') {
            statusText.textContent = "No speech detected. Listening again...";
            // Restart the loop if no speech was detected
            setTimeout(() => {
                recognition.start();
            }, 1000);
        } else {
            statusText.textContent = `Error: ${event.error}. Please try again.`;
            recordBtn.disabled = false;
        }
        // Reset images
        tomSpeakingImg.style.display = 'none';
        tomDefaultImg.style.display = 'block';
    };
};
// This is the new, improved "AI" logic
// This function is now replaced with an API call.
// function getTomResponse(text) { ... }

// IMPORTANT: Replace 'YOUR_API_KEY' with your actual Google AI Studio API key
const API_KEY = 'AIzaSyAE7fMrrx1a-s_V4hrekD7ZG_3Dmo1aPi4';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${AIzaSyAE7fMrrx1a-s_V4hrekD7ZG_3Dmo1aPi4}`;


// Function to get a response from the Gemini API
async function getTomResponse(prompt) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                text: prompt,
                            },
                        ],
                    },
                ],
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('API Error:', errorData);
            throw new Error(`API responded with status: ${response.status}`);
        }

        const data = await response.json();
        const aiText = data.candidates[0].content.parts[0].text;
        return aiText;
    } catch (error) {
        console.error("Failed to fetch response from Gemini API:", error);
        throw error;
    }
}

// The rest of the code remains the same as you provided

// Function to translate text using a free API
async function translateText(text, destLang) {
    if (destLang.startsWith('en')) {
        return text;
    }
    try {
        const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${destLang}`);
        const data = await response.json();
        return data.responseData.translatedText;
    } catch (error) {
        console.error("Translation error:", error);
        return text;
    }
}

// Function to speak the response using the Web Speech API or an online TTS service
function speakResponse(text, lang) {
    // Find a matching voice for the selected language
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const availableVoice = voices.find(voice => voice.lang === lang);

    if (availableVoice) {
        console.log("Using browser's built-in voice.");
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = 1;
        utterance.pitch = 1;

        // Show the "speaking" image
        tomDefaultImg.style.display = 'none';
        tomSpeakingImg.style.display = 'block';

        utterance.onend = () => {
            console.log('Speaking ended. Listening again...');
            // Reset to the default image after speaking is done
            tomSpeakingImg.style.display = 'none';
            tomDefaultImg.style.display = 'block';
            // Start the listening loop again
            startListening();
        };

        utterance.onerror = (event) => {
            console.error('Speech synthesis error', event);
            tomSpeakingImg.style.display = 'none';
            tomDefaultImg.style.display = 'block';
            startListening(); // Restart the loop even on error
        };

        synth.speak(utterance);
    } else {
        // FALLBACK METHOD: Use a web-based TTS API for languages without a local voice
        console.log("No local voice found. Using a web-based TTS service.");
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang.substring(0,2)}&q=${encodeURIComponent(text)}`;

        const audio = new Audio(ttsUrl);

        // Show the "speaking" image
        tomDefaultImg.style.display = 'none';
        tomSpeakingImg.style.display = 'block';
        
        // Handle audio playback end
        audio.onended = () => {
            console.log('Audio playback ended. Listening again...');
            tomSpeakingImg.style.display = 'none';
            tomDefaultImg.style.display = 'block';
            startListening();
        };
        
        audio.onerror = (e) => {
            console.error('Audio playback error:', e);
            tomSpeakingImg.style.display = 'none';
            tomDefaultImg.style.display = 'block';
            statusText.textContent = "Audio playback failed. Please check your internet connection.";
            startListening();
        };
        
        audio.play().catch(e => {
            console.error("Audio play failed, likely due to browser autoplay policy:", e);
            statusText.textContent = "Please click anywhere on the page to allow audio playback.";
            tomSpeakingImg.style.display = 'none';
            tomDefaultImg.style.display = 'block';
            startListening();
        });
    }
}

// Make sure to paste this new `getTomResponse` function into your existing code and replace the old one.