class AnimeAIAssistant {
    constructor() {
        this.isListening = false;
        this.ttsEnabled = true;
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.currentEmotion = 'neutral';
        
        this.init();
        this.setupEventListeners();
        this.setupSpeechRecognition();
        this.createParticles();
        
        // Store commonly used elements
        this.elements = {
            messageInput: document.getElementById('messageInput'),
            sendButton: document.getElementById('sendButton'),
            chatMessages: document.getElementById('chatMessages'),
            characterImage: document.getElementById('characterImage'),
            currentMood: document.getElementById('currentMood'),
            statusText: document.getElementById('statusText'),
            voiceIndicator: document.getElementById('voiceIndicator'),
            loadingOverlay: document.getElementById('loadingOverlay'),
            emotionEffects: document.getElementById('emotionEffects'),
            voiceToggleBtn: document.getElementById('voiceToggleBtn'),
            ttsToggleBtn: document.getElementById('ttsToggleBtn'),
            clearMemoryBtn: document.getElementById('clearMemoryBtn')
        };
    }

    init() {
        console.log('🌟 Anime AI Assistant initialized!');
        this.loadConversationHistory();
    }

    setupEventListeners() {
        // Send message events
        document.getElementById('sendButton').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        // Control buttons
        document.getElementById('voiceToggleBtn').addEventListener('click', () => this.toggleVoiceRecognition());
        document.getElementById('ttsToggleBtn').addEventListener('click', () => this.toggleTTS());
        document.getElementById('clearMemoryBtn').addEventListener('click', () => this.clearMemory());

        // Character interaction
        document.getElementById('characterImage').addEventListener('click', () => {
            this.playCharacterAnimation();
        });
    }

    setupSpeechRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';

            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                this.elements.messageInput.value = transcript;
                this.hideVoiceIndicator();
                this.sendMessage();
            };

            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.hideVoiceIndicator();
                this.showError('Voice recognition failed. Please try again.');
            };

            this.recognition.onend = () => {
                this.isListening = false;
                this.hideVoiceIndicator();
                this.elements.voiceToggleBtn.classList.remove('active');
            };
        } else {
            console.warn('Speech recognition not supported');
            this.elements.voiceToggleBtn.style.display = 'none';
        }
    }

    toggleVoiceRecognition() {
        if (!this.recognition) {
            this.showError('Voice recognition not available in this browser.');
            return;
        }

        if (this.isListening) {
            this.recognition.stop();
            this.hideVoiceIndicator();
        } else {
            try {
                this.recognition.start();
                this.isListening = true;
                this.showVoiceIndicator();
                this.elements.voiceToggleBtn.classList.add('active');
            } catch (error) {
                console.error('Failed to start voice recognition:', error);
                this.showError('Failed to start voice recognition.');
            }
        }
    }

    toggleTTS() {
        this.ttsEnabled = !this.ttsEnabled;
        this.elements.ttsToggleBtn.classList.toggle('active', this.ttsEnabled);
        
        if (!this.ttsEnabled) {
            this.synthesis.cancel(); // Stop any current speech
        }
        
        this.showMessage('ai', `Text-to-speech ${this.ttsEnabled ? 'enabled' : 'disabled'}! ${this.ttsEnabled ? '🔊' : '🔇'}`);
    }

    showVoiceIndicator() {
        this.elements.voiceIndicator.classList.add('active');
    }

    hideVoiceIndicator() {
        this.elements.voiceIndicator.classList.remove('active');
    }

    async sendMessage() {
        const message = this.elements.messageInput.value.trim();
        if (!message) return;

        // Clear input and disable send button
        this.elements.messageInput.value = '';
        this.elements.sendButton.disabled = true;

        // Show user message
        this.showMessage('user', message);
        this.showLoading(true);

        try {
            // Send to backend
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: message })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            // Update emotion and show AI response
            this.updateEmotion(data.emotion);
            this.showMessage('ai', data.response);
            
            // Text-to-speech
            if (this.ttsEnabled) {
                this.speak(data.response);
            }

        } catch (error) {
            console.error('Error sending message:', error);
            this.showMessage('ai', "Sorry, I'm having trouble responding right now. Please try again! 😅");
            this.showError('Failed to get response from AI assistant.');
        } finally {
            this.showLoading(false);
            this.elements.sendButton.disabled = false;
        }
    }

    showMessage(type, content, timestamp = null) {
        const messagesContainer = this.elements.chatMessages;
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        if (type === 'ai') {
            avatar.textContent = '🌟';
        }

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';

        const bubbleDiv = document.createElement('div');
        bubbleDiv.className = 'message-bubble';
        bubbleDiv.textContent = content;

        const timeDiv = document.createElement('div');
        timeDiv.className = 'message-time';
        timeDiv.textContent = timestamp || this.getCurrentTime();

        contentDiv.appendChild(bubbleDiv);
        contentDiv.appendChild(timeDiv);
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(contentDiv);

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    speak(text) {
        if (!this.ttsEnabled) return;

        // Cancel any current speech
        this.synthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1.2; // Slightly higher pitch for anime-style voice
        utterance.volume = 0.8;

        // Try to use a female voice if available
        const voices = this.synthesis.getVoices();
        const femaleVoice = voices.find(voice => 
            voice.name.toLowerCase().includes('female') || 
            voice.name.toLowerCase().includes('zira') ||
            voice.name.toLowerCase().includes('hazel')
        );
        
        if (femaleVoice) {
            utterance.voice = femaleVoice;
        }

        this.synthesis.speak(utterance);
    }

    updateEmotion(emotion) {
        if (this.currentEmotion === emotion) return;

        this.currentEmotion = emotion;
        
        // Update character image classes
        this.elements.characterImage.className = `character-image emotion-${emotion}`;
        
        // Update mood indicator
        const moodEmojis = {
            'happy': 'Happy 😊',
            'sad': 'Sad 😢',
            'angry': 'Angry 😠',
            'surprised': 'Surprised 😲',
            'worried': 'Worried 😰',
            'confused': 'Confused 🤔',
            'neutral': 'Calm 😌'
        };
        
        this.elements.currentMood.textContent = moodEmojis[emotion] || 'Neutral 😐';
        
        // Update status text
        const statusMessages = {
            'happy': 'Feeling great! ✨',
            'sad': 'Here for you 💙',
            'angry': 'Let\'s work it out 💪',
            'surprised': 'That\'s amazing! 🌟',
            'worried': 'Don\'t worry! 💫',
            'confused': 'Let me think... 🤔',
            'neutral': 'Ready to chat! 💫'
        };
        
        this.elements.statusText.textContent = statusMessages[emotion] || 'Ready to help!';
        
        // Trigger emotion effects
        this.triggerEmotionEffects(emotion);
        
        // Character animation
        this.playEmotionAnimation(emotion);
    }

    triggerEmotionEffects(emotion) {
        const effects = this.elements.emotionEffects;
        
        // Clear existing effects
        effects.querySelector('.sparkles').classList.remove('active');
        effects.querySelector('.heart-bubbles').classList.remove('active');
        effects.querySelector('.sweat-drops').classList.remove('active');
        
        // Add appropriate effects
        setTimeout(() => {
            switch(emotion) {
                case 'happy':
                case 'surprised':
                    effects.querySelector('.sparkles').classList.add('active');
                    break;
                case 'sad':
                    effects.querySelector('.heart-bubbles').classList.add('active');
                    break;
                case 'worried':
                case 'confused':
                    effects.querySelector('.sweat-drops').classList.add('active');
                    break;
            }
        }, 100);
    }

    playEmotionAnimation(emotion) {
        const character = this.elements.characterImage;
        
        // Add temporary animation class
        character.style.animation = '';
        
        setTimeout(() => {
            switch(emotion) {
                case 'happy':
                    character.style.animation = 'bounce 0.6s ease';
                    break;
                case 'surprised':
                    character.style.animation = 'bounce 0.8s ease';
                    break;
                case 'angry':
                    character.style.animation = 'shake 0.5s ease';
                    break;
            }
        }, 50);
        
        // Clear animation after completion
        setTimeout(() => {
            character.style.animation = '';
        }, 1000);
    }

    playCharacterAnimation() {
        const character = this.elements.characterImage;
        character.style.transform = 'scale(1.1) rotate(5deg)';
        
        setTimeout(() => {
            character.style.transform = '';
        }, 200);
        
        // Play a cheerful response
        const cheerfulResponses = [
            "Hi there! Thanks for clicking on me! 😊",
            "Yay! I love getting attention! ✨",
            "Hello! Ready for our next chat? 🌟",
            "That tickles! Hehe! 😄"
        ];
        
        const randomResponse = cheerfulResponses[Math.floor(Math.random() * cheerfulResponses.length)];
        this.showMessage('ai', randomResponse);
        
        if (this.ttsEnabled) {
            this.speak(randomResponse);
        }
    }

    showLoading(show) {
        this.elements.loadingOverlay.classList.toggle('active', show);
    }

    showError(message) {
        // Create a temporary error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-notification';
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #ff6b6b, #ee5a52);
            color: white;
            padding: 15px 20px;
            border-radius: 12px;
            box-shadow: 0 5px 15px rgba(255, 107, 107, 0.4);
            z-index: 1001;
            font-weight: 600;
            animation: slideInRight 0.3s ease;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            errorDiv.remove();
        }, 4000);
    }

    async clearMemory() {
        try {
            const response = await fetch('/api/clear-memory', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (response.ok) {
                this.elements.chatMessages.innerHTML = `
                    <div class="message ai-message">
                        <div class="message-avatar">🌟</div>
                        <div class="message-content">
                            <div class="message-bubble">
                                Memory cleared! I'm ready for a fresh conversation! ✨
                            </div>
                            <div class="message-time">Just now</div>
                        </div>
                    </div>
                `;
                
                this.updateEmotion('happy');
                
                if (this.ttsEnabled) {
                    this.speak("Memory cleared! I'm ready for a fresh conversation!");
                }
            }
        } catch (error) {
            console.error('Error clearing memory:', error);
            this.showError('Failed to clear memory.');
        }
    }

    async loadConversationHistory() {
        try {
            const response = await fetch('/api/memory?limit=5');
            if (response.ok) {
                const data = await response.json();
                // Could implement loading recent conversations here if desired
                console.log('Loaded conversation history:', data);
            }
        } catch (error) {
            console.error('Error loading conversation history:', error);
        }
    }

    getCurrentTime() {
        return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    createParticles() {
        const particleContainer = document.getElementById('particlesBg');
        
        // Create floating particles
        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: absolute;
                width: 4px;
                height: 4px;
                background: rgba(255, 255, 255, 0.6);
                border-radius: 50%;
                animation: float ${5 + Math.random() * 10}s infinite linear;
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                animation-delay: ${Math.random() * 10}s;
            `;
            particleContainer.appendChild(particle);
        }
    }
}

// Add CSS animations for particles and effects
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes float {
        0% { transform: translateY(100vh) rotate(0deg); opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { transform: translateY(-100vh) rotate(360deg); opacity: 0; }
    }
    
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.animeAssistant = new AnimeAIAssistant();
});

// Handle speech synthesis voices loading
window.speechSynthesis.onvoiceschanged = () => {
    console.log('Speech synthesis voices loaded');
};