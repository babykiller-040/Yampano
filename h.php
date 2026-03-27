<?php
session_start();
?>
<!DOCTYPE html>
<html lang="rw">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="images/cs dream.png" type="image/png">
    <title>Animated Parachute Download</title>
    <style>
        body {
            background-color: #050505;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            font-family: sans-serif;
            flex-direction: column;
        }

        .download-btn {
            background: none;
            border: none;
            cursor: pointer;
            position: relative;
            outline: none;
        }

        /* SVG Irimo umutaka n'umwambi */
        svg {
            width: 120px;
            height: 120px;
        }

        .circle-outline {
            fill: none;
            stroke: #222;
            stroke-width: 4;
            transition: stroke 0.4s;
        }

        .main-color {
            stroke: #00f3ff;
            stroke-width: 5;
            stroke-linecap: round;
            stroke-linejoin: round;
            fill: none;
            transition: all 0.5s ease;
        }

        /* Umutaka (Parachute) - uhishwe mbere */
        #parachute-top {
            opacity: 0;
            transform: translateY(20px);
        }

        /* Igihe ukanze kuri buto */
        .downloading .arrow-line {
            opacity: 0;
        }

        .downloading #parachute-top {
            opacity: 1;
            transform: translateY(0);
            /* Animation yo kumanuka mu kirere */
            animation: parachuteFloat 1.8s infinite ease-in-out;
        }

        @keyframes parachuteFloat {
            0%, 100% { transform: translateY(0) translateX(0); }
            50% { transform: translateY(-25px) translateX(5px); }
        }

        /* Progress Bar */
        .progress-box {
            margin-top: 30px;
            text-align: center;
            width: 200px;
            visibility: hidden;
        }

        .progress-box.visible {
            visibility: visible;
        }

        .bar {
            width: 100%;
            height: 4px;
            background: #222;
            border-radius: 2px;
            margin-bottom: 10px;
            overflow: hidden;
        }

        .fill {
            width: 0%;
            height: 100%;
            background: #00f3ff;
            box-shadow: 0 0 10px #00f3ff;
        }

        .status-txt {
            color: white;
            font-size: 14px;
        }

        .complete-msg {
            color: #00ff88;
            font-weight: bold;
            display: none;
            margin-bottom: 5px;
        }

        /* Success State */
        .finished .main-color {
            stroke: #00ff88;
        }
    </style>
</head>
<body>

    <button class="download-btn" id="btn">
        <svg viewBox="0 0 100 100">
            <circle class="circle-outline" cx="50" cy="50" r="45" />
            
            <g id="arrow-group" class="main-color">
                <path class="arrow-line" d="M50 30 V70 M35 55 L50 70 L65 55" />
            </g>

            <g id="parachute-top" class="main-color">
                <path d="M25 50 C25 20 75 20 75 50" />
                <path d="M25 50 L50 75 L75 50" stroke-width="2" />
                <circle cx="50" cy="75" r="3" fill="#00f3ff" />
            </g>
        </svg>
    </button>

    <div class="progress-box" id="pBox">
        <div class="complete-msg" id="msg">Complete</div>
        <div class="bar"><div class="fill" id="fill"></div></div>
        <div class="status-txt" id="stat">0%</div>
    </div>

    <script>
        const btn = document.getElementById('btn');
        const pBox = document.getElementById('pBox');
        const fill = document.getElementById('fill');
        const stat = document.getElementById('stat');
        const msg = document.getElementById('msg');
        const arrow = document.querySelector('.arrow-line');

        btn.addEventListener('click', () => {
            if(btn.classList.contains('downloading')) return;

            btn.classList.add('downloading');
            pBox.classList.add('visible');
            
            let progress = 0;
            const interval = setInterval(() => {
                progress += 1;
                fill.style.width = progress + '%';
                stat.innerText = progress + '%';

                if (progress >= 100) {
                    clearInterval(interval);
                    finish();
                }
            }, 50);
        });

        function finish() {
            btn.classList.remove('downloading');
            btn.classList.add('finished');
            
            // Hindura umutaka ube akamenyetso ka "Check"
            document.getElementById('parachute-top').style.display = 'none';
            arrow.setAttribute('d', 'M30 50 L45 65 L75 35');
            arrow.style.opacity = '1';
            
            msg.style.display = 'block';
            stat.style.color = '#00ff88';
        }

        // Global Keyboard Shortcuts
        (function(){
            document.addEventListener('keydown', (e) => {
                // Ctrl+K or / to focus search (if available)
                if ((e.ctrlKey && e.key === 'k') || e.key === '/') {
                    e.preventDefault();
                    const searchInput = document.getElementById('searchInput');
                    if (searchInput) { searchInput.focus(); searchInput.select(); }
                }
                // Ctrl+Shift+D to toggle dark mode (if available)
                if (e.ctrlKey && e.shiftKey && e.key === 'D') {
                    e.preventDefault();
                    const modeToggle = document.getElementById('ModeToggle');
                    if (modeToggle) { modeToggle.click(); }
                }
                // Alt+H to go home
                if (e.altKey && e.key === 'h') {
                    e.preventDefault();
                    window.location.href = 'home.php';
                }

                // History navigation: '<' => back, '>' => forward
                // Skip when user is typing in an input/textarea or contenteditable
                const active = document.activeElement;
                const isTyping = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);
                if (!isTyping) {
                    if (e.key === '<') {
                        e.preventDefault();
                        window.history.back();
                    }
                    if (e.key === '>') {
                        e.preventDefault();
                        window.history.forward();
                    }
                }
            });
        })();
        // Navigation hint (dismissible)
        (function(){
            try { if (localStorage.getItem('historyHintDismissed')) return; } catch(e) {}
            const hint = document.createElement('div');
            hint.className = 'fixed bottom-4 left-4 bg-gray-900 text-white px-4 py-2 rounded shadow z-50';
            hint.style.opacity = '0';
            hint.style.transition = 'opacity 200ms ease';
            hint.innerHTML = `<span>Press '<' to go back, '>' to go forward</span>`;
            const btn = document.createElement('button');
            btn.className = 'ml-3 bg-gray-700 px-2 py-1 rounded text-sm';
            btn.innerText = 'Got it';
            btn.addEventListener('click', () => { try{ localStorage.setItem('historyHintDismissed','1'); }catch(e){}; hint.remove(); });
            hint.appendChild(btn);
            document.addEventListener('DOMContentLoaded', () => { document.body.appendChild(hint); setTimeout(()=> hint.style.opacity='1', 120); });
            if (document.readyState === 'complete' || document.readyState === 'interactive') { document.body.appendChild(hint); setTimeout(()=> hint.style.opacity='1', 120); }
        })();

        // Back to Top Button
        const style = document.createElement('style');
        style.textContent = `
            #backToTop {
                position: fixed;
                bottom: 30px;
                right: 30px;
                width: 50px;
                height: 50px;
                background: linear-gradient(135deg, #00ff88, #00ffcc);
                border: none;
                border-radius: 50%;
                cursor: pointer;
                display: none;
                align-items: center;
                justify-content: center;
                font-size: 24px;
                color: #000;
                box-shadow: 0 8px 30px rgba(0, 255, 136, 0.4);
                z-index: 999;
                transition: all 0.3s ease;
            }
            #backToTop:hover {
                transform: translateY(-5px);
                box-shadow: 0 12px 40px rgba(0, 255, 136, 0.6);
            }
            #backToTop.show {
                display: flex;
            }
            @media (max-width: 768px) {
                #backToTop {
                    width: 45px;
                    height: 45px;
                    bottom: 20px;
                    right: 20px;
                    font-size: 20px;
                }
            }
        `;
        document.head.appendChild(style);

        const backToTopBtn = document.createElement('button');
        backToTopBtn.id = 'backToTop';
        backToTopBtn.setAttribute('aria-label', 'Back to top');
        backToTopBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        document.body.appendChild(backToTopBtn);

        const scrollToTop = () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                backToTopBtn.classList.add('show');
            } else {
                backToTopBtn.classList.remove('show');
            }
        });

        backToTopBtn.addEventListener('click', scrollToTop);
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Home') {
                e.preventDefault();
                scrollToTop();
            }
        });
    </script>
<script src="clock.js" defer></script>
</body>
</html>
