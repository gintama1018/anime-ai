# Replit.md

## Overview

This is an interactive Anime AI Assistant web application that features a conversational AI with emotion detection, speech synthesis, and an animated character interface. The system provides a chat-based interaction with visual feedback through character animations and emotion-based responses. The application is built as a Flask web service with a frontend featuring an anime character that responds to user emotions and conversations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Single Page Application**: HTML template-based interface with vanilla JavaScript
- **Character Animation System**: CSS-based animations with emotion state management
- **Real-time Chat Interface**: Dynamic message rendering with typing indicators
- **Speech Integration**: Web Speech API for voice recognition and text-to-speech
- **Responsive Design**: Flexbox layout with animated particle backgrounds

### Backend Architecture
- **Flask Web Framework**: Lightweight Python web server with RESTful API endpoints
- **Emotion Detection Engine**: Keyword-based emotion analysis using pattern matching
- **Conversation Memory System**: JSON-based persistent storage for chat history
- **CORS-Enabled API**: Cross-origin resource sharing for frontend-backend communication

### Data Storage Solutions
- **File-Based Persistence**: JSON file storage for conversation history and user preferences
- **In-Memory Processing**: Runtime emotion detection and response generation
- **Session Management**: Conversation threading with timestamp tracking

### Core Features
- **Emotion Recognition**: Text analysis for emotional context (happy, sad, angry, surprised, worried, confused)
- **Conversational Memory**: Persistent chat history with user preference learning
- **Character State Management**: Visual emotion representation through CSS classes
- **Speech Synthesis**: Browser-based text-to-speech for AI responses
- **Voice Recognition**: Speech-to-text input processing

## External Dependencies

### Frontend Dependencies
- **Google Fonts**: Nunito font family for typography
- **Web Speech API**: Browser-native speech recognition and synthesis
- **CSS Animations**: Native browser animation support

### Backend Dependencies
- **Flask**: Python web framework for HTTP handling
- **Flask-CORS**: Cross-origin resource sharing middleware
- **Python Standard Library**: JSON processing, datetime handling, regex patterns, file I/O operations

### Development Tools
- **Static Asset Serving**: Flask's built-in static file handling
- **Template Rendering**: Jinja2 templating engine for HTML generation

### Browser APIs
- **SpeechRecognition**: Voice input processing
- **SpeechSynthesis**: Text-to-speech output
- **DOM Manipulation**: Dynamic content updates and animations