class AnimeAIAssistant {
    constructor() {
        this.isListening = false;
        this.ttsEnabled = true;
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.currentEmotion = 'neutral';
        
        // Live2D properties
        this.live2dModel = null;
        this.pixiApp = null;
        this.isLive2DLoaded = false;
        this.currentMotion = null;
        this.isLipSyncing = false;
        
        // Store commonly used elements FIRST before calling any methods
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
            clearMemoryBtn: document.getElementById('clearMemoryBtn'),
            live2dContainer: document.getElementById('live2dContainer'),
            live2dCanvas: document.getElementById('live2dCanvas')
        };
        
        // Now initialize methods that depend on this.elements
        this.init();
        this.setupEventListeners();
        this.setupSpeechRecognition();
        this.createParticles();
        this.initLive2D();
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
        
        // Live2D container interaction (added dynamically in initLive2D)
        document.getElementById('live2dContainer').addEventListener('click', () => {
            this.playRandomMotion();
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

        // Start Live2D lip-sync animation
        utterance.onstart = () => {
            this.startLipSync(text);
        };

        utterance.onend = () => {
            this.isLipSyncing = false;
        };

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

    // Live2D Methods
    async initLive2D() {
        console.log('🎮 Initializing Live2D system...');
        
        // Wait for libraries to load with retry mechanism
        await this.waitForLive2DDependencies();
        
        try {
            // Check if Live2D dependencies are loaded
            if (typeof PIXI === 'undefined' || typeof PIXI.live2d === 'undefined') {
                console.warn('Live2D dependencies not loaded, falling back to static image');
                this.fallbackToStaticImage();
                return;
            }
            
            // Create PIXI application
            const canvas = this.elements.live2dCanvas;
            if (!canvas) {
                throw new Error('Live2D canvas element not found');
            }
            
            this.pixiApp = new PIXI.Application({
                view: canvas,
                width: 300,
                height: 400,
                backgroundColor: 0x000000,
                backgroundAlpha: 0,
                antialias: true,
                resolution: window.devicePixelRatio || 1,
                autoDensity: true
            });

            // Load Live2D model
            await this.loadLive2DModel();
            
            console.log('✨ Live2D system initialized successfully!');
            
        } catch (error) {
            console.error('Failed to initialize Live2D:', error);
            this.fallbackToStaticImage();
        }
    }

    async waitForLive2DDependencies(maxRetries = 10, delay = 500) {
        for (let i = 0; i < maxRetries; i++) {
            if (typeof PIXI !== 'undefined' && typeof PIXI.live2d !== 'undefined') {
                return true;
            }
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        
        console.warn('Live2D dependencies failed to load after retries');
        return false;
    }

    async loadLive2DModel() {
        try {
            console.log('📱 Loading Hiyori Live2D model...');
            
            // Load the Live2D model
            this.live2dModel = await PIXI.live2d.Live2DModel.from('/static/live2d/Hiyori/Hiyori.model3.json');
            
            if (!this.live2dModel) {
                throw new Error('Failed to load Live2D model');
            }

            // Configure model
            this.live2dModel.anchor.set(0.5, 0.5);
            this.live2dModel.x = this.pixiApp.screen.width / 2;
            this.live2dModel.y = this.pixiApp.screen.height / 2;
            
            // Scale to fit
            const scale = Math.min(
                this.pixiApp.screen.width / this.live2dModel.width,
                this.pixiApp.screen.height / this.live2dModel.height
            ) * 0.8;
            this.live2dModel.scale.set(scale);

            // Add to stage
            this.pixiApp.stage.addChild(this.live2dModel);
            
            // Enable interaction
            this.live2dModel.interactive = true;
            this.live2dModel.buttonMode = true;
            this.live2dModel.on('pointerdown', () => this.playRandomMotion());

            // Start idle motion
            this.startIdleAnimation();
            
            this.isLive2DLoaded = true;
            console.log('✅ Hiyori model loaded successfully!');
            
        } catch (error) {
            console.error('Failed to load Live2D model:', error);
            throw error;
        }
    }

    fallbackToStaticImage() {
        console.log('📸 Falling back to static image');
        this.elements.live2dContainer.style.display = 'none';
        this.elements.characterImage.style.display = 'block';
        this.isLive2DLoaded = false;
    }

    startIdleAnimation() {
        if (!this.isLive2DLoaded || !this.live2dModel) return;
        
        // Play random idle motion
        const idleMotions = ['Idle'];
        const randomMotion = idleMotions[Math.floor(Math.random() * idleMotions.length)];
        this.live2dModel.motion(randomMotion);
    }

    playRandomMotion() {
        if (!this.isLive2DLoaded || !this.live2dModel) return;
        
        // Play interaction motion
        this.live2dModel.motion('TapBody');
        this.showMessage('ai', "You touched me! That tickles! 😊");
    }

    playEmotionAnimation(emotion) {
        if (!this.isLive2DLoaded || !this.live2dModel) {
            // Fallback to CSS animation for static image
            this.updateStaticImageEmotion(emotion);
            return;
        }

        // Update Live2D container emotion class
        this.elements.live2dContainer.className = `live2d-container emotion-${emotion}`;

        // Play appropriate motion based on emotion
        const emotionMotions = {
            'happy': 'Idle',
            'sad': 'Idle', 
            'angry': 'Idle',
            'surprised': 'TapBody',
            'worried': 'Idle',
            'confused': 'Idle',
            'neutral': 'Idle'
        };

        const motion = emotionMotions[emotion] || 'Idle';
        try {
            this.live2dModel.motion(motion);
        } catch (error) {
            console.warn('Failed to play emotion motion:', error);
        }
    }

    updateStaticImageEmotion(emotion) {
        // Update static image emotion classes as fallback
        this.elements.characterImage.className = `character-image emotion-${emotion} fallback-image`;
    }

    startLipSync(text) {
        if (!this.isLive2DLoaded || !this.live2dModel) return;
        
        this.isLipSyncing = true;
        
        // Simple lip sync simulation
        const duration = text.length * 50; // Approximate speaking time
        const lipSyncInterval = setInterval(() => {
            if (!this.isLipSyncing) {
                clearInterval(lipSyncInterval);
                return;
            }
            
            // Random lip movement
            const openness = Math.random() * 0.8;
            try {
                this.live2dModel.internalModel.coreModel.setParameterValueByIndex(
                    this.live2dModel.internalModel.coreModel.getParameterIndex('ParamMouthOpenY'),
                    openness
                );
            } catch (error) {
                // Silently handle parameter access errors
            }
        }, 100);

        // Stop lip sync after duration
        setTimeout(() => {
            this.isLipSyncing = false;
            clearInterval(lipSyncInterval);
            
            // Reset mouth to closed
            try {
                this.live2dModel.internalModel.coreModel.setParameterValueByIndex(
                    this.live2dModel.internalModel.coreModel.getParameterIndex('ParamMouthOpenY'),
                    0
                );
            } catch (error) {
                // Silently handle parameter access errors
            }
        }, duration);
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