from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import json
import datetime
import random
import re
import os
from typing import Dict, List, Optional

app = Flask(__name__)
CORS(app)

class EmotionDetector:
    """Simple emotion detection based on keywords and patterns"""
    
    def __init__(self):
        self.emotion_keywords = {
            'happy': ['happy', 'joy', 'great', 'awesome', 'wonderful', 'excited', 'love', 'amazing', 'fantastic', 'good', 'smile', 'laugh'],
            'sad': ['sad', 'down', 'depressed', 'unhappy', 'cry', 'tears', 'hurt', 'pain', 'lonely', 'broken'],
            'angry': ['angry', 'mad', 'furious', 'annoyed', 'irritated', 'hate', 'frustrated', 'rage'],
            'surprised': ['wow', 'amazing', 'incredible', 'unbelievable', 'shocked', 'surprised', 'omg', 'whoa'],
            'worried': ['worried', 'anxious', 'nervous', 'scared', 'afraid', 'concerned', 'stress'],
            'confused': ['confused', 'lost', 'dont understand', "don't understand", 'what', 'huh', 'unclear']
        }
        
    def detect_emotion(self, text: str) -> str:
        text_lower = text.lower()
        emotion_scores = {}
        
        for emotion, keywords in self.emotion_keywords.items():
            score = sum(1 for keyword in keywords if keyword in text_lower)
            if score > 0:
                emotion_scores[emotion] = score
        
        if not emotion_scores:
            return 'neutral'
        
        return max(emotion_scores.items(), key=lambda x: x[1])[0]

class ConversationMemory:
    """Memory system for storing and retrieving conversation history"""
    
    def __init__(self):
        self.conversations = []
        self.user_preferences = {}
        self.load_memory()
    
    def add_conversation(self, user_input: str, ai_response: str, emotion: str):
        conversation = {
            'timestamp': datetime.datetime.now().isoformat(),
            'user_input': user_input,
            'ai_response': ai_response,
            'emotion': emotion,
            'id': len(self.conversations)
        }
        self.conversations.append(conversation)
        self.save_memory()
    
    def get_recent_conversations(self, limit: int = 5) -> List[Dict]:
        return self.conversations[-limit:] if self.conversations else []
    
    def get_conversation_context(self) -> str:
        recent = self.get_recent_conversations(3)
        if not recent:
            return ""
        
        context = "Recent conversation context:\n"
        for conv in recent:
            context += f"User: {conv['user_input'][:50]}...\n"
            context += f"AI: {conv['ai_response'][:50]}...\n"
        return context
    
    def save_memory(self):
        try:
            with open('conversation_memory.json', 'w', encoding='utf-8') as f:
                json.dump({
                    'conversations': self.conversations,
                    'user_preferences': self.user_preferences
                }, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"Error saving memory: {e}")
    
    def load_memory(self):
        try:
            if os.path.exists('conversation_memory.json'):
                with open('conversation_memory.json', 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    self.conversations = data.get('conversations', [])
                    self.user_preferences = data.get('user_preferences', {})
        except Exception as e:
            print(f"Error loading memory: {e}")

class AIPersonality:
    """Cheerful and helpful anime assistant personality"""
    
    def __init__(self):
        self.personality_traits = {
            'cheerful': True,
            'helpful': True,
            'curious': True,
            'supportive': True,
            'playful': True
        }
        
        self.greeting_responses = [
            "Hello there! I'm so happy to see you! How can I help you today? ✨",
            "Hi! Welcome back! I've been waiting to chat with you! What's on your mind?",
            "Hey! Great to see you again! I'm here and ready to help with anything you need!",
            "Hello! I'm feeling extra cheerful today! What would you like to talk about?",
            "Hi there! I'm your friendly AI assistant, and I'm excited to help you! What can I do?"
        ]
        
        self.emotion_responses = {
            'happy': [
                "I'm so glad to hear you're happy! Your joy makes me happy too! 😊",
                "That's wonderful! I love seeing you in such a good mood!",
                "Yay! Your happiness is contagious! Keep spreading those good vibes!"
            ],
            'sad': [
                "Oh no, I'm sorry you're feeling sad. I'm here for you! Want to talk about it?",
                "I can sense you're not feeling great. Remember, I'm always here to listen and help! 💙",
                "It's okay to feel sad sometimes. Would you like me to try to cheer you up?"
            ],
            'angry': [
                "I can tell you're frustrated. Take a deep breath with me! I'm here to help work through this.",
                "It sounds like something is really bothering you. Want to tell me what's wrong?",
                "I understand you're upset. Let's talk it through together, okay?"
            ],
            'surprised': [
                "Wow! That does sound surprising! Tell me more about what happened!",
                "Oh my! I'm intrigued! I love hearing about surprising things!",
                "That caught me off guard too! What an interesting development!"
            ],
            'worried': [
                "I can sense your worry. Remember, I'm here to help you through anything!",
                "It's natural to feel worried sometimes. What's troubling you? Maybe I can help!",
                "Don't worry too much! Together we can figure out whatever is bothering you!"
            ],
            'confused': [
                "No worries about being confused! I'm here to help clarify things. What can I explain?",
                "Confusion happens to everyone! Let me try to help make things clearer for you!",
                "That's okay! I love helping people understand things better. What's puzzling you?"
            ],
            'neutral': [
                "I'm here and ready to help with whatever you need!",
                "How can I assist you today? I'm all ears!",
                "What would you like to talk about or work on together?"
            ]
        }
        
        self.fallback_responses = [
            "That's really interesting! I wish I knew more about that topic. Can you tell me more?",
            "Hmm, that's a great question! While I don't have the perfect answer, I'm here to chat about it!",
            "I love learning new things from you! Even though I might not know everything, I enjoy our conversations!",
            "You've got me thinking! I may not have all the answers, but I'm always excited to explore ideas with you!",
            "That's fascinating! I'm still learning, but I'd love to hear your thoughts on that!"
        ]
    
    def get_response(self, user_input: str, emotion: str, context: str = "") -> str:
        user_input_lower = user_input.lower()
        
        # Greeting detection
        greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening']
        if any(greeting in user_input_lower for greeting in greetings):
            return random.choice(self.greeting_responses)
        
        # Emotion-based responses
        if emotion in self.emotion_responses:
            emotion_response = random.choice(self.emotion_responses[emotion])
            
            # Add contextual follow-up based on content
            if 'help' in user_input_lower or 'assist' in user_input_lower:
                emotion_response += " What specific thing would you like help with?"
            elif '?' in user_input:
                emotion_response += " I'd love to try answering your question!"
            
            return emotion_response
        
        # Topic-based responses
        if any(word in user_input_lower for word in ['weather', 'time', 'date']):
            return "I'd love to help with that, but I don't have access to real-time information right now! Is there anything else I can help you with?"
        
        if any(word in user_input_lower for word in ['joke', 'funny', 'laugh']):
            jokes = [
                "Why don't scientists trust atoms? Because they make up everything! 😄",
                "What do you call a bear with no teeth? A gummy bear! 🐻",
                "Why did the math book look so sad? Because it was full of problems! 📚"
            ]
            return random.choice(jokes)
        
        if any(word in user_input_lower for word in ['song', 'music', 'sing']):
            return "🎵 I love music! While I can't sing right now, I'd love to chat about your favorite songs or artists! What kind of music do you enjoy?"
        
        if any(word in user_input_lower for word in ['game', 'play', 'fun']):
            return "Games are so fun! I love playing word games or trivia! Want to play 20 questions or have me tell you a riddle? 🎮"
        
        # Default fallback
        return random.choice(self.fallback_responses)

# Initialize components
emotion_detector = EmotionDetector()
memory = ConversationMemory()
personality = AIPersonality()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        user_message = data.get('message', '').strip()
        
        if not user_message:
            return jsonify({'error': 'Message cannot be empty'}), 400
        
        # Detect emotion
        emotion = emotion_detector.detect_emotion(user_message)
        
        # Get conversation context
        context = memory.get_conversation_context()
        
        # Generate response using personality system
        ai_response = personality.get_response(user_message, emotion, context)
        
        # Store in memory
        memory.add_conversation(user_message, ai_response, emotion)
        
        return jsonify({
            'response': ai_response,
            'emotion': emotion,
            'timestamp': datetime.datetime.now().isoformat()
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/emotion', methods=['POST'])
def detect_emotion():
    try:
        data = request.get_json()
        text = data.get('text', '')
        
        emotion = emotion_detector.detect_emotion(text)
        
        return jsonify({
            'emotion': emotion,
            'confidence': 0.8  # Placeholder confidence score
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/memory', methods=['GET'])
def get_memory():
    try:
        limit = request.args.get('limit', 10, type=int)
        conversations = memory.get_recent_conversations(limit)
        
        return jsonify({
            'conversations': conversations,
            'total_conversations': len(memory.conversations)
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/status', methods=['GET'])
def status():
    return jsonify({
        'status': 'online',
        'personality': personality.personality_traits,
        'total_conversations': len(memory.conversations),
        'current_emotion': 'happy',  # Default cheerful state
        'features': {
            'chat': True,
            'emotion_detection': True,
            'memory': True,
            'voice_recognition': True,
            'text_to_speech': True
        }
    })

@app.route('/api/clear-memory', methods=['POST'])
def clear_memory():
    try:
        memory.conversations = []
        memory.save_memory()
        return jsonify({'message': 'Memory cleared successfully'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/test-live2d')
def test_live2d():
    """Test endpoint to check Live2D files"""
    live2d_path = 'static/live2d/Hiyori'
    
    files_check = {
        'model_file': os.path.exists(f'{live2d_path}/Hiyori.model3.json'),
        'moc_file': os.path.exists(f'{live2d_path}/Hiyori.moc3'),
        'texture_files': [
            os.path.exists(f'{live2d_path}/Hiyori.2048/texture_00.png'),
            os.path.exists(f'{live2d_path}/Hiyori.2048/texture_01.png')
        ],
        'motion_files_count': len([f for f in os.listdir(f'{live2d_path}/motions') if f.endswith('.motion3.json')]) if os.path.exists(f'{live2d_path}/motions') else 0
    }
    
    return jsonify({
        'live2d_status': 'files_checked',
        'files_check': files_check,
        'timestamp': datetime.datetime.now().isoformat()
    })

if __name__ == '__main__':
    # Create templates directory if it doesn't exist
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static', exist_ok=True)
    
    app.run(host='0.0.0.0', port=5000, debug=True)