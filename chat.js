// chat.js - Логика чата
// Хранит данные в localStorage для автономной работы

const STORAGE_KEY = 'notd_chats';
const CURRENT_USER = 'me';

// ============ УТИЛИТЫ ============

function loadChats() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveChats(chats) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

function formatTime(date) {
    const d = new Date(date);
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============ DOM-ЭЛЕМЕНТЫ ============

const chatList = document.getElementById('chatList');
const chatSidebar = document.getElementById('chatSidebar');
const emptyState = document.getElementById('emptyState');
const startChatForm = document.getElementById('startChatForm');
const chatView = document.getElementById('chatView');

const newChatBtn = document.getElementById('newChatBtn');
const chatUserInput = document.getElementById('chatUserInput');
const chatError = document.getElementById('chatError');
const startChatBtn = document.getElementById('startChatBtn');
const cancelChatBtn = document.getElementById('cancelChatBtn');

const chatHeaderTitle = document.getElementById('chatHeaderTitle');
const chatHeaderLabel = chatHeaderTitle.querySelector('span');
const messagesBox = document.getElementById('messagesBox');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const backToListBtn = document.getElementById('backToListBtn');

// ============ СОСТОЯНИЕ ============

let currentChatId = null;
let chats = loadChats();

// ============ РЕНДЕР СПИСКА ЧАТОВ ============

function renderChatList() {
    if (chats.length === 0) {
        chatList.innerHTML = `
            <div class="chat-item" style="opacity: 0.5; cursor: default;">
                <div class="chat-item-name">Нет диалогов</div>
                <div class="chat-item-preview">Нажмите "+ Новый" чтобы начать</div>
            </div>
        `;
        return;
    }

    chatList.innerHTML = chats.map(chat => {
        const lastMsg = chat.messages[chat.messages.length - 1];
        const preview = lastMsg ? lastMsg.text : 'Нет сообщений';
        const isActive = chat.id === currentChatId ? 'active' : '';

        return `
            <div class="chat-item ${isActive}" data-chat-id="${chat.id}">
                <div class="chat-item-name">${escapeHtml(chat.partnerName)}</div>
                <div class="chat-item-preview">${escapeHtml(preview)}</div>
            </div>
        `;
    }).join('');

    // Навешиваем обработчики клика
    chatList.querySelectorAll('.chat-item[data-chat-id]').forEach(item => {
        item.addEventListener('click', () => openChat(item.dataset.chatId));
    });
}

// ============ ОТКРЫТИЕ ЧАТА ============

function openChat(chatId) {
    currentChatId = chatId;
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;

    // Переключаем видимость
    emptyState.hidden = true;
    startChatForm.hidden = true;
    chatView.hidden = false;

    // Обновляем заголовок
    chatHeaderLabel.textContent = `Чат с ${chat.partnerName}`;

    // Рендерим сообщения
    renderMessages(chat);

    // Обновляем активный элемент в списке
    renderChatList();

    // На мобильном скрываем сайдбар
    if (window.innerWidth <= 768) {
        chatSidebar.classList.add('hidden-mobile');
    }
}

function renderMessages(chat) {
    if (chat.messages.length === 0) {
        messagesBox.innerHTML = `
            <div class="message theirs" style="opacity: 0.6;">
                Начните диалог первым
            </div>
        `;
        return;
    }

    messagesBox.innerHTML = chat.messages.map(msg => {
        const isMine = msg.sender === CURRENT_USER;
        return `
            <div class="message ${isMine ? 'mine' : 'theirs'}">
                <div>${escapeHtml(msg.text)}</div>
                <div class="message-time">${formatTime(msg.time)}</div>
            </div>
        `;
    }).join('');

    // Скролл вниз
    messagesBox.scrollTop = messagesBox.scrollHeight;
}

// ============ СОЗДАНИЕ НОВОГО ЧАТА ============

newChatBtn.addEventListener('click', () => {
    emptyState.hidden = true;
    chatView.hidden = true;
    startChatForm.hidden = false;
    chatUserInput.value = '';
    chatError.textContent = '';
    chatUserInput.focus();
});

cancelChatBtn.addEventListener('click', () => {
    startChatForm.hidden = true;
    if (currentChatId) {
        openChat(currentChatId);
    } else {
        emptyState.hidden = false;
    }
});

startChatBtn.addEventListener('click', createNewChat);

chatUserInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        createNewChat();
    }
});

function createNewChat() {
    const partnerName = chatUserInput.value.trim();

    if (!partnerName) {
        chatError.textContent = 'Введите имя собеседника';
        chatUserInput.focus();
        return;
    }

    if (partnerName.length < 2) {
        chatError.textContent = 'Имя слишком короткое';
        chatUserInput.focus();
        return;
    }

    // Проверяем, нет ли уже чата с этим именем
    const existingChat = chats.find(c =>
        c.partnerName.toLowerCase() === partnerName.toLowerCase()
    );
    if (existingChat) {
        openChat(existingChat.id);
        return;
    }

    // Создаём новый чат
    const newChat = {
        id: generateId(),
        partnerName: partnerName,
        messages: [],
        createdAt: new Date().toISOString()
    };

    chats.unshift(newChat);
    saveChats(chats);

    openChat(newChat.id);
}

// ============ ОТПРАВКА СООБЩЕНИЙ ============

sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || !currentChatId) return;

    const chat = chats.find(c => c.id === currentChatId);
    if (!chat) return;

    // Добавляем сообщение
    chat.messages.push({
        id: generateId(),
        text: text,
        sender: CURRENT_USER,
        time: new Date().toISOString()
    });

    saveChats(chats);

    // Очищаем поле и обновляем UI
    messageInput.value = '';
    renderMessages(chat);
    renderChatList();

    // Имитация ответа собеседника (для демо)
    setTimeout(() => simulateReply(chat), 1000 + Math.random() * 2000);
}

// ============ ИМИТАЦИЯ ОТВЕТА (ДЕМО) ============

const REPLIES = [
    'Привет! Как дела?',
    'Интересно, расскажи подробнее',
    'Ок, понял',
    'Давай обсудим это позже',
    'Согласен с тобой',
    'Хм, надо подумать',
    'Круто! 🔥',
    'А что ты думаешь по этому поводу?'
];

function simulateReply(chat) {
    if (currentChatId !== chat.id) return;

    const reply = REPLIES[Math.floor(Math.random() * REPLIES.length)];

    chat.messages.push({
        id: generateId(),
        text: reply,
        sender: 'partner',
        time: new Date().toISOString()
    });

    saveChats(chats);
    renderMessages(chat);
    renderChatList();
}

// ============ МОБИЛЬНАЯ НАВИГАЦИЯ ============

if (backToListBtn) {
    backToListBtn.addEventListener('click', () => {
        chatSidebar.classList.remove('hidden-mobile');
        currentChatId = null;
        chatView.hidden = true;
        emptyState.hidden = false;
        renderChatList();
    });
}

// ============ ИНИЦИАЛИЗАЦИЯ ============

renderChatList();