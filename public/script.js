document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');
    const themeToggle = document.getElementById('theme-toggle');

    let conversationHistory = [];

    /**
     * Sets the theme for the application and saves it to localStorage.
     * @param {string} theme - The theme to set ('dark' or 'light').
     */
    const setTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        themeToggle.checked = theme === 'dark';
    };

    /**
     * Handles the theme toggle change event.
     */
    themeToggle.addEventListener('change', () => {
        const newTheme = themeToggle.checked ? 'dark' : 'light';
        setTheme(newTheme);
    });

    // Apply saved theme on initial load, defaulting to 'light'
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);


    /**
     * Formats markdown-like text from the model into HTML.
     * @param {string} text - The raw text response from the model.
     * @returns {string} - An HTML string.
     */
    const formatBotResponse = (text) => {
        let html = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

        html = html
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/^### (.*$)/gm, '<h3>$1</h3>')
            .replace(/^---$/gm, '<hr>')
            .replace(/^\* (.*$)/gm, '<li>$1</li>');

        html = html.replace(/((<li>.*<\/li>\s*)+)/g, '<ul>$1</ul>');
        return html.replace(/\n/g, '<br>');
    };

    /**
     * Appends a message to the chat box.
     * @param {string} role - The role of the sender ('user' or 'bot').
     * @param {string} text - The message content.
     * @returns {HTMLElement} The created message element.
     */
    const addMessage = (role, text) => {
        const messageWrapper = document.createElement('div');
        messageWrapper.classList.add('chat-message', `${role}-message`);

        if (role === 'bot') {
            messageWrapper.innerHTML = formatBotResponse(text);
        } else {
            const messageContent = document.createElement('p');
            messageContent.textContent = text;
            messageWrapper.appendChild(messageContent);
        }
        
        chatBox.appendChild(messageWrapper);
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageWrapper;
    };

    /**
     * Handles the form submission to send a user's message.
     */
    const handleChatSubmit = async (event) => {
        event.preventDefault();
        const userMessageText = userInput.value.trim();

        if (!userMessageText) return;

        addMessage('user', userMessageText);
        conversationHistory.push({ role: 'user', text: userMessageText });
        userInput.value = '';

        const thinkingMessageElement = addMessage('bot', 'Thinking...');

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ conversation: conversationHistory }),
            });

            if (!response.ok) throw new Error('Network response was not ok.');

            const data = await response.json();

            if (data && data.result) {
                thinkingMessageElement.innerHTML = formatBotResponse(data.result);
                conversationHistory.push({ role: 'model', text: data.result });
            } else {
                thinkingMessageElement.innerHTML = '<p>Sorry, no response received.</p>';
            }
        } catch (error) {
            console.error('Fetch error:', error);
            thinkingMessageElement.innerHTML = '<p>Failed to get response from server.</p>';
        } finally {
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    };

    chatForm.addEventListener('submit', handleChatSubmit);
});