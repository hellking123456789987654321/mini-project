// ========================
// FlashForge — Flash Card Generator
// ========================

(function () {
    'use strict';

    // ===== LOCAL STORAGE KEY =====
    const STORAGE_KEY = 'flashforge_decks';

    // ===== STATE =====
    let decks = loadDecks();
    let currentStudyDeckId = null;
    let studyCards = [];
    let studyIndex = 0;
    let studyResults = { easy: 0, ok: 0, hard: 0 };
    let editingCard = { deckId: null, cardIndex: null };
    let viewingDeckId = null;

    // ===== DOM REFS =====
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);

    // Views
    const decksView = $('#decks-view');
    const studyView = $('#study-view');

    // Nav
    const navDecks = $('#nav-decks');
    const navStudy = $('#nav-study');

    // Creator
    const deckSelect = $('#deck-select');
    const newDeckBtn = $('#new-deck-btn');
    const newDeckGroup = $('#new-deck-group');
    const newDeckInput = $('#new-deck-input');
    const saveDeckBtn = $('#save-deck-btn');
    const cancelDeckBtn = $('#cancel-deck-btn');
    const cardFront = $('#card-front');
    const cardBack = $('#card-back');
    const addCardBtn = $('#add-card-btn');

    // Deck list
    const deckList = $('#deck-list');
    const emptyState = $('#empty-state');

    // Deck modal
    const deckModalOverlay = $('#deck-modal-overlay');
    const modalDeckTitle = $('#modal-deck-title');
    const modalCardList = $('#modal-card-list');
    const modalCloseBtn = $('#modal-close-btn');
    const deleteDeckBtn = $('#delete-deck-btn');

    // Edit modal
    const editModalOverlay = $('#edit-modal-overlay');
    const editCardFront = $('#edit-card-front');
    const editCardBack = $('#edit-card-back');
    const editModalCloseBtn = $('#edit-modal-close-btn');
    const editCancelBtn = $('#edit-cancel-btn');
    const editSaveBtn = $('#edit-save-btn');

    // Study
    const studySetup = $('#study-setup');
    const studyDeckList = $('#study-deck-list');
    const studyEmpty = $('#study-empty');
    const studySession = $('#study-session');
    const studyComplete = $('#study-complete');
    const exitStudyBtn = $('#exit-study-btn');
    const shuffleBtn = $('#shuffle-btn');
    const studyCounter = $('#study-counter');
    const studyProgressFill = $('#study-progress-fill');
    const flashcard = $('#flashcard');
    const flashcardContainer = $('#flashcard-container');
    const fcFrontText = $('#fc-front-text');
    const fcBackText = $('#fc-back-text');
    const prevCardBtn = $('#prev-card-btn');
    const nextCardBtn = $('#next-card-btn');
    const markHard = $('#mark-hard');
    const markOk = $('#mark-ok');
    const markEasy = $('#mark-easy');
    const statTotal = $('#stat-total');
    const statEasy = $('#stat-easy');
    const statOk = $('#stat-ok');
    const statHard = $('#stat-hard');
    const restartStudyBtn = $('#restart-study-btn');
    const backToDecksBtn = $('#back-to-decks-btn');
    const toastContainer = $('#toast-container');

    // ===== PERSISTENCE =====
    function loadDecks() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch {
            return [];
        }
    }

    function saveDecks() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }

    // ===== TOAST =====
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toastContainer.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    // ===== NAVIGATION =====
    function switchView(viewName) {
        $$('.nav-btn').forEach(b => b.classList.remove('active'));
        $$('.view').forEach(v => v.classList.remove('active-view'));

        if (viewName === 'decks') {
            navDecks.classList.add('active');
            decksView.classList.add('active-view');
        } else {
            navStudy.classList.add('active');
            studyView.classList.add('active-view');
            renderStudySetup();
        }
    }

    navDecks.addEventListener('click', () => switchView('decks'));
    navStudy.addEventListener('click', () => {
        switchView('study');
        exitStudySession();
    });

    // ===== DECK SELECT POPULATION =====
    function populateDeckSelect() {
        const val = deckSelect.value;
        deckSelect.innerHTML = '<option value="">— Select a deck —</option>';
        decks.forEach(d => {
            const opt = document.createElement('option');
            opt.value = d.id;
            opt.textContent = d.name;
            deckSelect.appendChild(opt);
        });
        if (val && decks.find(d => d.id === val)) {
            deckSelect.value = val;
        }
    }

    // ===== RENDER DECK LIST (Decks View) =====
    function renderDeckList() {
        deckList.innerHTML = '';
        if (decks.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        }
        emptyState.classList.add('hidden');

        decks.forEach(deck => {
            const card = document.createElement('div');
            card.className = 'deck-card';
            card.innerHTML = `
                <div class="deck-card-name">${escapeHtml(deck.name)}</div>
                <div class="deck-card-count"><span>${deck.cards.length}</span> card${deck.cards.length !== 1 ? 's' : ''}</div>
            `;
            card.addEventListener('click', () => openDeckModal(deck.id));
            deckList.appendChild(card);
        });
    }

    // ===== NEW DECK =====
    newDeckBtn.addEventListener('click', () => {
        newDeckGroup.classList.remove('hidden');
        newDeckInput.focus();
    });

    cancelDeckBtn.addEventListener('click', () => {
        newDeckGroup.classList.add('hidden');
        newDeckInput.value = '';
    });

    saveDeckBtn.addEventListener('click', createNewDeck);
    newDeckInput.addEventListener('keydown', e => { if (e.key === 'Enter') createNewDeck(); });

    function createNewDeck() {
        const name = newDeckInput.value.trim();
        if (!name) {
            showToast('Please enter a deck name.', 'error');
            return;
        }
        if (decks.find(d => d.name.toLowerCase() === name.toLowerCase())) {
            showToast('A deck with that name already exists.', 'error');
            return;
        }
        const newDeck = { id: generateId(), name, cards: [], createdAt: Date.now() };
        decks.push(newDeck);
        saveDecks();
        newDeckInput.value = '';
        newDeckGroup.classList.add('hidden');
        populateDeckSelect();
        renderDeckList();
        deckSelect.value = newDeck.id;
        showToast(`Deck "${name}" created!`, 'success');
    }

    // ===== ADD CARD =====
    addCardBtn.addEventListener('click', () => {
        const deckId = deckSelect.value;
        const front = cardFront.value.trim();
        const back = cardBack.value.trim();

        if (!deckId) { showToast('Please select or create a deck first.', 'error'); return; }
        if (!front) { showToast('Please enter text for the front of the card.', 'error'); return; }
        if (!back) { showToast('Please enter text for the back of the card.', 'error'); return; }

        const deck = decks.find(d => d.id === deckId);
        if (!deck) return;

        deck.cards.push({ front, back });
        saveDecks();
        cardFront.value = '';
        cardBack.value = '';
        renderDeckList();
        showToast('Card added!', 'success');
        cardFront.focus();
    });

    // ===== DECK MODAL =====
    function openDeckModal(deckId) {
        viewingDeckId = deckId;
        const deck = decks.find(d => d.id === deckId);
        if (!deck) return;

        modalDeckTitle.textContent = deck.name;
        renderModalCards(deck);
        deckModalOverlay.classList.add('show');
    }

    function renderModalCards(deck) {
        modalCardList.innerHTML = '';
        if (deck.cards.length === 0) {
            modalCardList.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:24px 0;">No cards in this deck yet.</p>';
            return;
        }

        deck.cards.forEach((card, i) => {
            const item = document.createElement('div');
            item.className = 'card-item';
            item.innerHTML = `
                <div class="card-item-content">
                    <div class="card-item-front">${escapeHtml(card.front)}</div>
                    <div class="card-item-back">${escapeHtml(card.back)}</div>
                </div>
                <div class="card-item-actions">
                    <button class="btn btn-ghost btn-sm edit-card-btn" title="Edit" data-index="${i}">✏️</button>
                    <button class="btn btn-ghost btn-sm delete-card-btn" title="Delete" data-index="${i}">🗑️</button>
                </div>
            `;
            modalCardList.appendChild(item);
        });

        // Edit card
        modalCardList.querySelectorAll('.edit-card-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.dataset.index);
                openEditModal(deck.id, idx);
            });
        });

        // Delete card
        modalCardList.querySelectorAll('.delete-card-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(btn.dataset.index);
                deck.cards.splice(idx, 1);
                saveDecks();
                renderModalCards(deck);
                renderDeckList();
                populateDeckSelect();
                showToast('Card deleted.', 'info');
            });
        });
    }

    function closeDeckModal() {
        deckModalOverlay.classList.remove('show');
        viewingDeckId = null;
    }

    modalCloseBtn.addEventListener('click', closeDeckModal);
    deckModalOverlay.addEventListener('click', (e) => {
        if (e.target === deckModalOverlay) closeDeckModal();
    });

    // Delete Deck
    deleteDeckBtn.addEventListener('click', () => {
        if (!viewingDeckId) return;
        const deck = decks.find(d => d.id === viewingDeckId);
        if (!deck) return;
        if (!confirm(`Delete the deck "${deck.name}" and all its cards?`)) return;

        decks = decks.filter(d => d.id !== viewingDeckId);
        saveDecks();
        closeDeckModal();
        populateDeckSelect();
        renderDeckList();
        showToast(`Deck "${deck.name}" deleted.`, 'info');
    });

    // ===== EDIT CARD MODAL =====
    function openEditModal(deckId, cardIndex) {
        editingCard = { deckId, cardIndex };
        const deck = decks.find(d => d.id === deckId);
        if (!deck || !deck.cards[cardIndex]) return;

        editCardFront.value = deck.cards[cardIndex].front;
        editCardBack.value = deck.cards[cardIndex].back;
        editModalOverlay.classList.add('show');
    }

    function closeEditModal() {
        editModalOverlay.classList.remove('show');
        editingCard = { deckId: null, cardIndex: null };
    }

    editModalCloseBtn.addEventListener('click', closeEditModal);
    editCancelBtn.addEventListener('click', closeEditModal);
    editModalOverlay.addEventListener('click', (e) => {
        if (e.target === editModalOverlay) closeEditModal();
    });

    editSaveBtn.addEventListener('click', () => {
        const { deckId, cardIndex } = editingCard;
        const deck = decks.find(d => d.id === deckId);
        if (!deck || cardIndex === null) return;

        const front = editCardFront.value.trim();
        const back = editCardBack.value.trim();
        if (!front || !back) { showToast('Both sides must have text.', 'error'); return; }

        deck.cards[cardIndex] = { front, back };
        saveDecks();
        closeEditModal();
        renderModalCards(deck);
        renderDeckList();
        showToast('Card updated!', 'success');
    });

    // ===== STUDY MODE =====
    function renderStudySetup() {
        studyDeckList.innerHTML = '';
        const available = decks.filter(d => d.cards.length > 0);

        if (available.length === 0) {
            studyEmpty.classList.remove('hidden');
            return;
        }
        studyEmpty.classList.add('hidden');

        available.forEach(deck => {
            const card = document.createElement('div');
            card.className = 'deck-card';
            card.innerHTML = `
                <div class="deck-card-name">${escapeHtml(deck.name)}</div>
                <div class="deck-card-count"><span>${deck.cards.length}</span> card${deck.cards.length !== 1 ? 's' : ''}</div>
            `;
            card.addEventListener('click', () => startStudy(deck.id));
            studyDeckList.appendChild(card);
        });
    }

    function startStudy(deckId) {
        const deck = decks.find(d => d.id === deckId);
        if (!deck || deck.cards.length === 0) return;

        currentStudyDeckId = deckId;
        studyCards = [...deck.cards];
        studyIndex = 0;
        studyResults = { easy: 0, ok: 0, hard: 0 };

        studySetup.classList.add('hidden');
        studyComplete.classList.add('hidden');
        studySession.classList.remove('hidden');
        showStudyCard();
    }

    function showStudyCard() {
        if (studyIndex >= studyCards.length) {
            endStudySession();
            return;
        }

        const card = studyCards[studyIndex];
        fcFrontText.textContent = card.front;
        fcBackText.textContent = card.back;
        flashcard.classList.remove('flipped');
        studyCounter.textContent = `${studyIndex + 1} / ${studyCards.length}`;
        studyProgressFill.style.width = `${((studyIndex + 1) / studyCards.length) * 100}%`;
    }

    // Flip
    flashcardContainer.addEventListener('click', () => {
        flashcard.classList.toggle('flipped');
    });

    // Keyboard support
    document.addEventListener('keydown', (e) => {
        if (!studySession.classList.contains('hidden')) {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                flashcard.classList.toggle('flipped');
            }
            if (e.key === 'ArrowLeft') prevCard();
            if (e.key === 'ArrowRight') nextCard();
            if (e.key === '1') markConfidence('hard');
            if (e.key === '2') markConfidence('ok');
            if (e.key === '3') markConfidence('easy');
        }
    });

    function prevCard() {
        if (studyIndex > 0) {
            studyIndex--;
            showStudyCard();
        }
    }

    function nextCard() {
        studyIndex++;
        showStudyCard();
    }

    function markConfidence(level) {
        studyResults[level]++;
        nextCard();
    }

    prevCardBtn.addEventListener('click', prevCard);
    nextCardBtn.addEventListener('click', nextCard);
    markHard.addEventListener('click', () => markConfidence('hard'));
    markOk.addEventListener('click', () => markConfidence('ok'));
    markEasy.addEventListener('click', () => markConfidence('easy'));

    // Shuffle
    shuffleBtn.addEventListener('click', () => {
        for (let i = studyCards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [studyCards[i], studyCards[j]] = [studyCards[j], studyCards[i]];
        }
        studyIndex = 0;
        studyResults = { easy: 0, ok: 0, hard: 0 };
        showStudyCard();
        showToast('Cards shuffled!', 'info');
    });

    function endStudySession() {
        studySession.classList.add('hidden');
        studyComplete.classList.remove('hidden');

        const total = studyResults.easy + studyResults.ok + studyResults.hard;
        statTotal.textContent = total;
        statEasy.textContent = studyResults.easy;
        statOk.textContent = studyResults.ok;
        statHard.textContent = studyResults.hard;
    }

    function exitStudySession() {
        studySession.classList.add('hidden');
        studyComplete.classList.add('hidden');
        studySetup.classList.remove('hidden');
        renderStudySetup();
    }

    exitStudyBtn.addEventListener('click', exitStudySession);
    restartStudyBtn.addEventListener('click', () => {
        studyComplete.classList.add('hidden');
        startStudy(currentStudyDeckId);
    });
    backToDecksBtn.addEventListener('click', () => {
        switchView('decks');
        exitStudySession();
    });

    // ===== UTILS =====
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.appendChild(document.createTextNode(str));
        return div.innerHTML;
    }

    // ===== INIT =====
    populateDeckSelect();
    renderDeckList();

})();
