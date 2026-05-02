
const APP_CONFIG = {
    USE_CUSTOM_ICONS: true, 
    X_ICON_PATH: 'assets/x-icon2.png', 
    O_ICON_PATH: 'assets/o-icon2.png'  
};


const GameState = {
    board: Array(9).fill(null),
    currentPlayer: 'X',
    gameActive: false,
    gameMode: 'single', 
    playerNames: { X: 'Player 1', O: 'Player 2' },
    scores: { X: 0, O: 0, Draws: 0 },
    isComputerThinking: false,

    resetRound() {
        this.board = Array(9).fill(null);
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.isComputerThinking = false;
    },

    fullReset() {
        this.resetRound();
        this.scores = { X: 0, O: 0, Draws: 0 };
        this.gameMode = 'single';
        this.playerNames = { X: 'Player 1', O: 'Player 2' };
    }
};


const GameLogic = (() => {
    const winningCombinations = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], 
        [0, 3, 6], [1, 4, 7], [2, 5, 8], 
        [0, 4, 8], [2, 4, 6]             
    ];

    const getWinningCombo = (board, player) => {
        return winningCombinations.find(combo => {
            return combo.every(index => board[index] === player);
        }) || null;
    };

    const isDraw = (board) => {
        return board.every(cell => cell !== null);
    };

    const findWinningMove = (board, symbol) => {
        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                board[i] = symbol; 
                const wins = getWinningCombo(board, symbol) !== null;
                board[i] = null; 
                if (wins) return i;
            }
        }
        return -1;
    };

    const getComputerBestMove = (board) => {
        const winMove = findWinningMove(board, 'O');
        if (winMove !== -1) return winMove;

        const blockMove = findWinningMove(board, 'X');
        if (blockMove !== -1) return blockMove;

        if (board[4] === null) return 4;

        const corners = [0, 2, 6, 8];
        const availableCorners = corners.filter(i => board[i] === null);
        if (availableCorners.length > 0) {
            return availableCorners[Math.floor(Math.random() * availableCorners.length)];
        }

        const sides = [1, 3, 5, 7];
        const availableSides = sides.filter(i => board[i] === null);
        if (availableSides.length > 0) {
            return availableSides[Math.floor(Math.random() * availableSides.length)];
        }

        return -1; 
    };

    return { getWinningCombo, isDraw, getComputerBestMove };
})();


const UIController = (() => {
    const screens = {
        setup: document.getElementById('setup-screen'),
        game: document.getElementById('game-screen')
    };
    
    const setupUI = {
        nameSection: document.getElementById('name-input-section'),
        inputX: document.getElementById('player-x-name'),
        inputO: document.getElementById('player-o-name')
    };

    const gameUI = {
        boardCells: document.querySelectorAll('.cell'),
        turnIndicator: document.getElementById('turn-indicator'),
        scoreX: document.getElementById('score-x'),
        scoreO: document.getElementById('score-o'),
        scoreDraws: document.getElementById('score-draws'),
        scoreNameX: document.getElementById('score-name-x'),
        scoreNameO: document.getElementById('score-name-o'),
        overlay: document.getElementById('message-overlay'),
        overlayMessage: document.getElementById('overlay-message')
    };

    const playSound = (type) => {}; // Hook for audio

    return {
        showSetupScreen: () => {
            screens.game.classList.remove('active');
            screens.game.classList.add('hidden');
            screens.setup.classList.remove('hidden');
            screens.setup.classList.add('active');
            setupUI.nameSection.classList.add('hidden');
        },
        showGameScreen: () => {
            screens.setup.classList.remove('active');
            screens.setup.classList.add('hidden');
            screens.game.classList.remove('hidden');
            screens.game.classList.add('active');
        },
        showNameInputs: (mode) => {
            setupUI.nameSection.classList.remove('hidden');
            if (mode === 'single') {
                setupUI.inputO.value = 'AI Computer';
                setupUI.inputO.disabled = true;
            } else {
                setupUI.inputO.value = 'Player 2';
                setupUI.inputO.disabled = false;
            }
        },

        getPlayerNames: () => ({
            X: setupUI.inputX.value.trim() || 'Player 1',
            O: setupUI.inputO.value.trim() || 'Player 2'
        }),

        renderBoard: (boardState) => {
            gameUI.boardCells.forEach((cell, index) => {
                const mark = boardState[index];
                
                if (!mark && cell.innerHTML !== '') {
                    cell.innerHTML = '';
                    cell.className = 'cell'; 
                } else if (mark && cell.innerHTML === '') {
                    if (APP_CONFIG.USE_CUSTOM_ICONS) {
                        const iconSrc = mark === 'X' ? APP_CONFIG.X_ICON_PATH : APP_CONFIG.O_ICON_PATH;
                        cell.innerHTML = `<img src="${iconSrc}" class="mark-icon" alt="${mark}">`;
                    } else {
                        // Marks are naturally white based on CSS now
                        cell.innerHTML = `<span class="mark-text">${mark}</span>`;
                    }
                    playSound('move');
                }
            });
        },

        updateTurnIndicator: (playerName) => {
            gameUI.turnIndicator.textContent = `${playerName}'s Turn`;
        },

        updateScores: (scores, names) => {
            gameUI.scoreNameX.textContent = names.X;
            gameUI.scoreNameO.textContent = names.O;
            gameUI.scoreX.textContent = scores.X;
            gameUI.scoreO.textContent = scores.O;
            gameUI.scoreDraws.textContent = scores.Draws;
        },

        highlightWin: (winningCombo) => {
            winningCombo.forEach(index => {
                gameUI.boardCells[index].classList.add('win-highlight');
            });
            playSound('win');
        },

        showOverlayMessage: (message, isDraw) => {
            gameUI.overlayMessage.textContent = message;
            gameUI.overlayMessage.style.color = isDraw ? "var(--text-white)" : "var(--text-white)";
            gameUI.overlay.classList.remove('hidden');
        },

        hideOverlay: () => {
            gameUI.overlay.classList.add('hidden');
        }
    };
})();


const AppController = (() => {
    
    const init = () => {
        bindEvents();
    };

    const bindEvents = () => {
        document.getElementById('btn-single').addEventListener('click', () => selectMode('single'));
        document.getElementById('btn-two').addEventListener('click', () => selectMode('two'));
        document.getElementById('btn-start-game').addEventListener('click', startGame);

        document.getElementById('board').addEventListener('click', handleCellClick);
        document.getElementById('btn-reset-game').addEventListener('click', resetFullGame);
        
        document.getElementById('btn-next-round').addEventListener('click', nextRound);
        document.getElementById('btn-reset-game-overlay').addEventListener('click', resetFullGame);
    };

    const selectMode = (mode) => {
        GameState.gameMode = mode;
        UIController.showNameInputs(mode);
    };

    const startGame = () => {
        GameState.playerNames = UIController.getPlayerNames();
        GameState.resetRound();
        
        UIController.updateScores(GameState.scores, GameState.playerNames);
        UIController.updateTurnIndicator(GameState.playerNames[GameState.currentPlayer]);
        UIController.renderBoard(GameState.board);
        UIController.hideOverlay();
        UIController.showGameScreen();
    };

    const handleCellClick = (e) => {
        if (!GameState.gameActive) return;
        if (GameState.isComputerThinking) return;
        
        const cell = e.target.closest('.cell');
        if (!cell) return;
        
        const index = parseInt(cell.getAttribute('data-index'));
        if (GameState.board[index] !== null) return; 

        processMove(index);
    };

    const processMove = (index) => {
        GameState.board[index] = GameState.currentPlayer;
        UIController.renderBoard(GameState.board);

        const winningCombo = GameLogic.getWinningCombo(GameState.board, GameState.currentPlayer);
        if (winningCombo) {
            handleWin(winningCombo);
            return;
        }

        if (GameLogic.isDraw(GameState.board)) {
            handleDraw();
            return;
        }

        GameState.currentPlayer = GameState.currentPlayer === 'X' ? 'O' : 'X';
        UIController.updateTurnIndicator(GameState.playerNames[GameState.currentPlayer]);

        if (GameState.gameMode === 'single' && GameState.currentPlayer === 'O') {
            GameState.isComputerThinking = true;
            setTimeout(() => {
                const aiMove = GameLogic.getComputerBestMove(GameState.board);
                if (aiMove !== -1) {
                    processMove(aiMove);
                }
                GameState.isComputerThinking = false;
            }, 600);
        }
    };

    const handleWin = (winningCombo) => {
        GameState.gameActive = false;
        GameState.scores[GameState.currentPlayer]++;
        
        UIController.highlightWin(winningCombo);
        UIController.updateScores(GameState.scores, GameState.playerNames);
        
        const winnerName = GameState.playerNames[GameState.currentPlayer];
        
        setTimeout(() => {
            UIController.showOverlayMessage(`${winnerName} Wins!`, false);
        }, 500); 
    };

    const handleDraw = () => {
        GameState.gameActive = false;
        GameState.scores.Draws++;
        
        UIController.updateScores(GameState.scores, GameState.playerNames);
        setTimeout(() => {
            UIController.showOverlayMessage("It's a Draw!", true);
        }, 400);
    };

    const nextRound = () => {
        GameState.resetRound();
        UIController.hideOverlay();
        UIController.renderBoard(GameState.board);
        UIController.updateTurnIndicator(GameState.playerNames[GameState.currentPlayer]);
    };

    const resetFullGame = () => {
        GameState.fullReset();
        UIController.hideOverlay();
        UIController.renderBoard(GameState.board);
        UIController.showSetupScreen();
    };

    return { init };
})();

document.addEventListener('DOMContentLoaded', AppController.init);