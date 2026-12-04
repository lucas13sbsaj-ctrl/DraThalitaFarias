"use strict";

/* ========================================
   INICIALIZAÇÃO DO SITE
======================================== */

function iniciarSite() {

    const html = document.documentElement;
    const body = document.body;

    const mediaMobile = window.matchMedia("(max-width: 768px)");
    const mediaMenu = window.matchMedia("(max-width: 1100px)");

    const movimentoReduzido = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );


    /* ========================================
       FUNÇÕES AUXILIARES
    ======================================== */

    function limitar(valor, minimo, maximo) {
        return Math.min(Math.max(valor, minimo), maximo);
    }

    function normalizarIndice(indice, total) {
        return ((indice % total) + total) % total;
    }

    function formatarNumero(numero) {
        return String(numero).padStart(2, "0");
    }

    function observarMedia(media, callback) {

        if (typeof media.addEventListener === "function") {
            media.addEventListener("change", callback);
        } else {
            media.addListener(callback);
        }

    }

    function executarModulo(nome, callback) {

        try {

            callback();

            return true;

        } catch (erro) {

            console.error(
                `Erro ao inicializar ${nome}:`,
                erro
            );

            return false;

        }

    }


    /* ========================================
       CABEÇALHO E WHATSAPP FLUTUANTE
    ======================================== */

    function iniciarCabecalho() {

        const header = document.querySelector("header");

        const hero = document.querySelector(".hero-section");

        const whatsapp = document.querySelector(
            ".whatsapp-float"
        );

        let framePendente = false;


        function atualizarCabecalho() {

            const scrollAtual = Math.max(
                window.scrollY,
                0
            );

            if (header) {

                header.classList.toggle(
                    "scrolled",
                    scrollAtual > 30
                );

            }

            if (whatsapp) {

                const limite = hero
                    ? hero.offsetHeight * 0.65
                    : 450;

                whatsapp.classList.toggle(
                    "show",
                    scrollAtual > limite
                );

            }

            framePendente = false;

        }


        function solicitarAtualizacao() {

            if (framePendente) return;

            framePendente = true;

            requestAnimationFrame(
                atualizarCabecalho
            );

        }


        window.addEventListener(
            "scroll",
            solicitarAtualizacao,
            { passive: true }
        );

        window.addEventListener(
            "resize",
            solicitarAtualizacao,
            { passive: true }
        );

        window.addEventListener(
            "load",
            solicitarAtualizacao
        );

        window.addEventListener(
            "pageshow",
            solicitarAtualizacao
        );

        atualizarCabecalho();

    }


    /* ========================================
       MENU MOBILE CIRCULAR
    ======================================== */

    function iniciarMenuMobile() {

        const botao = document.getElementById(
            "btnMenu"
        );

        const menu = document.getElementById(
            "menuMobile"
        );

        const header = document.querySelector(
            "header"
        );

        if (!botao || !menu) return;

        const links = Array.from(
            menu.querySelectorAll("a[href]")
        );

        let menuAberto = false;
        let scrollAnterior = 0;

        let focoAnterior = null;
        let frameFoco = null;

        const elementosBloqueados = new Map();

        let estilosAnteriores = null;


        /* Origem da expansão circular */

        function atualizarOrigemMenu() {

            const posicao = botao.getBoundingClientRect();

            const centroX =
                posicao.left + posicao.width / 2;

            const centroY =
                posicao.top + posicao.height / 2;

            menu.style.setProperty(
                "--menu-x",
                `${centroX}px`
            );

            menu.style.setProperty(
                "--menu-y",
                `${centroY}px`
            );

        }


        /* Bloqueia a rolagem de fundo */

        function bloquearRolagem() {

            scrollAnterior = window.scrollY;

            estilosAnteriores = {

                position: body.style.position,
                top: body.style.top,
                left: body.style.left,
                right: body.style.right,
                width: body.style.width,
                overflow: body.style.overflow

            };

            body.style.position = "fixed";
            body.style.top = `-${scrollAnterior}px`;
            body.style.left = "0";
            body.style.right = "0";
            body.style.width = "100%";
            body.style.overflow = "hidden";

        }


        function liberarRolagem() {

            if (!estilosAnteriores) return;

            Object.entries(estilosAnteriores).forEach(
                ([propriedade, valor]) => {

                    body.style[propriedade] = valor;

                }
            );

            estilosAnteriores = null;

            const comportamentoAnterior =
                html.style.scrollBehavior;

            html.style.scrollBehavior = "auto";

            window.scrollTo(
                0,
                scrollAnterior
            );

            html.style.scrollBehavior =
                comportamentoAnterior;

        }


        /* Impede interação com o conteúdo de fundo */

        function bloquearConteudo() {

            Array.from(body.children).forEach(
                elemento => {

                    if (
                        elemento === menu ||
                        elemento === header ||
                        elemento.tagName === "SCRIPT" ||
                        elemento.tagName === "STYLE"
                    ) {
                        return;
                    }

                    elementosBloqueados.set(
                        elemento,
                        elemento.hasAttribute("inert")
                    );

                    elemento.setAttribute(
                        "inert",
                        ""
                    );

                }
            );

        }


        function liberarConteudo() {

            elementosBloqueados.forEach(
                (jaEstavaBloqueado, elemento) => {

                    if (!jaEstavaBloqueado) {

                        elemento.removeAttribute(
                            "inert"
                        );

                    }

                }
            );

            elementosBloqueados.clear();

        }


        /* Abre o menu */

        function abrirMenu() {

            if (
                menuAberto ||
                !mediaMenu.matches
            ) {
                return;
            }

            atualizarOrigemMenu();

            menuAberto = true;

            focoAnterior =
                document.activeElement;

            bloquearRolagem();
            bloquearConteudo();

            body.classList.add(
                "menu-aberto"
            );

            menu.removeAttribute(
                "inert"
            );

            menu.removeAttribute(
                "aria-hidden"
            );

            menu.classList.add(
                "active"
            );

            botao.classList.add(
                "ativo"
            );

            botao.setAttribute(
                "aria-expanded",
                "true"
            );

            botao.setAttribute(
                "aria-label",
                "Fechar menu"
            );

            menu.scrollTop = 0;

            frameFoco = requestAnimationFrame(
                () => {

                    frameFoco = null;

                    if (menuAberto && links.length) {

                        links[0].focus({
                            preventScroll: true
                        });

                    }

                }
            );

        }


        /* Fecha o menu */

        function fecharMenu({
            restaurarFoco = true
        } = {}) {

            if (!menuAberto) return;

            menuAberto = false;

            if (frameFoco !== null) {

                cancelAnimationFrame(
                    frameFoco
                );

                frameFoco = null;

            }

            menu.classList.remove(
                "active"
            );

            botao.classList.remove(
                "ativo"
            );

            body.classList.remove(
                "menu-aberto"
            );

            botao.setAttribute(
                "aria-expanded",
                "false"
            );

            botao.setAttribute(
                "aria-label",
                "Abrir menu"
            );

            liberarConteudo();
            liberarRolagem();

            if (restaurarFoco) {

                const destinoFoco =
                    focoAnterior instanceof HTMLElement &&
                    focoAnterior.getClientRects().length
                        ? focoAnterior
                        : botao;

                destinoFoco.focus({
                    preventScroll: true
                });

            } else if (
                menu.contains(document.activeElement)
            ) {

                document.activeElement.blur();

            }

            menu.setAttribute(
                "inert",
                ""
            );

            menu.setAttribute(
                "aria-hidden",
                "true"
            );

            focoAnterior = null;

        }


        /* Alterna entre aberto e fechado */

        botao.addEventListener(
            "click",
            () => {

                if (menuAberto) {

                    fecharMenu();

                } else {

                    abrirMenu();

                }

            }
        );


        /* Navegação pelos links */

        links.forEach(link => {

            link.addEventListener(
                "click",
                evento => {

                    const href =
                        link.getAttribute("href");

                    if (
                        !href ||
                        !href.startsWith("#")
                    ) {

                        fecharMenu({
                            restaurarFoco: false
                        });

                        return;

                    }

                    const destino =
                        document.getElementById(
                            href.slice(1)
                        );

                    if (!destino) {

                        fecharMenu();

                        return;

                    }

                    evento.preventDefault();

                    fecharMenu({
                        restaurarFoco: false
                    });

                    requestAnimationFrame(() => {

                        destino.scrollIntoView({

                            behavior: movimentoReduzido.matches
                                ? "instant"
                                : "smooth",

                            block: "start"

                        });

                        if (
                            window.location.hash !== href
                        ) {

                            history.pushState(
                                null,
                                "",
                                href
                            );

                        }

                        if (
                            !destino.hasAttribute("tabindex")
                        ) {

                            destino.setAttribute(
                                "tabindex",
                                "-1"
                            );

                            destino.addEventListener(
                                "blur",
                                () => {

                                    destino.removeAttribute(
                                        "tabindex"
                                    );

                                },
                                { once: true }
                            );

                        }

                        destino.focus({
                            preventScroll: true
                        });

                    });

                }
            );

        });


        /* Escape e controle de foco */

        document.addEventListener(
            "keydown",
            evento => {

                if (!menuAberto) return;

                if (evento.key === "Escape") {

                    evento.preventDefault();

                    fecharMenu();

                    return;

                }

                if (evento.key !== "Tab") {
                    return;
                }

                const elementosFocaveis = [

                    botao,
                    ...links

                ];

                const primeiro =
                    elementosFocaveis[0];

                const ultimo =
                    elementosFocaveis[
                        elementosFocaveis.length - 1
                    ];

                if (
                    evento.shiftKey &&
                    document.activeElement === primeiro
                ) {

                    evento.preventDefault();

                    ultimo.focus();

                } else if (
                    !evento.shiftKey &&
                    document.activeElement === ultimo
                ) {

                    evento.preventDefault();

                    primeiro.focus();

                }

            }
        );


        /* Fecha ao retornar para o desktop */

        observarMedia(
            mediaMenu,
            () => {

                if (!mediaMenu.matches) {

                    fecharMenu({
                        restaurarFoco: false
                    });

                }

            }
        );

        window.addEventListener(
            "resize",
            () => {

                if (menuAberto) {

                    atualizarOrigemMenu();

                }

            },
            { passive: true }
        );

        window.addEventListener(
            "popstate",
            () => {

                if (menuAberto) {

                    fecharMenu({
                        restaurarFoco: false
                    });

                }

            }
        );

        menu.setAttribute(
            "aria-hidden",
            "true"
        );

    }


    /* ========================================
       DIFERENCIAIS AUTOMÁTICOS DA HERO
    ======================================== */

    function iniciarDiferenciais() {

        const container = document.getElementById(
            "heroFeatures"
        );

        const track = document.getElementById(
            "heroFeaturesTrack"
        );

        const indicadoresContainer =
            document.getElementById(
                "featuresIndicators"
            );

        const botaoPausa =
            document.getElementById(
                "featurePause"
            );

        if (!container || !track) return;

        const viewport = container.querySelector(
            ".hero-features-viewport"
        );

        if (!viewport) return;

        const itens = Array.from(
            track.querySelectorAll(
                ".feature-item:not(.feature-clone)"
            )
        );

        const indicadores = indicadoresContainer

            ? Array.from(
                indicadoresContainer.querySelectorAll(
                    ".feature-indicator"
                )
            )

            : [];

        const total = itens.length;

        if (total < 2) return;


        /* Configurações */

        const INTERVALO = 5000;
        const DURACAO_TRANSICAO = 650;

        let indiceAtual = 0;
        let posicaoAtual = 1;

        let temporizador = null;
        let temporizadorTransicao = null;

        let emTransicao = false;
        let modoMobile = false;

        let pausaManual = false;
        let mouseSobre = false;
        let focoDentro = false;
        let tocando = false;

        let visivelNaTela = true;

        let clonePrimeiro = null;
        let cloneUltimo = null;

        let inicioToqueX = 0;
        let inicioToqueY = 0;

        let geracaoPosicao = 0;


        /* Atualiza os indicadores */

        function atualizarIndicadores() {

            indicadores.forEach(
                (indicador, indice) => {

                    const ativo =
                        indice === indiceAtual;

                    indicador.classList.toggle(
                        "is-active",
                        ativo
                    );

                    if (ativo) {

                        indicador.setAttribute(
                            "aria-current",
                            "true"
                        );

                    } else {

                        indicador.removeAttribute(
                            "aria-current"
                        );

                    }

                }
            );

        }


        /* Atualiza os elementos acessíveis */

        function atualizarItens() {

            itens.forEach(
                (item, indice) => {

                    const ativo =
                        indice === indiceAtual;

                    item.classList.toggle(
                        "is-active",
                        ativo
                    );

                    if (modoMobile) {

                        item.setAttribute(
                            "aria-hidden",
                            String(!ativo)
                        );

                        item.toggleAttribute(
                            "inert",
                            !ativo
                        );

                    } else {

                        item.removeAttribute(
                            "aria-hidden"
                        );

                        item.removeAttribute(
                            "inert"
                        );

                    }

                }
            );

            atualizarIndicadores();

        }


        /* Cria cópias para o loop infinito */

        function criarClone(item) {

            const clone = item.cloneNode(true);

            clone.classList.add(
                "feature-clone"
            );

            clone.classList.remove(
                "is-active"
            );

            clone.setAttribute(
                "aria-hidden",
                "true"
            );

            clone.setAttribute(
                "inert",
                ""
            );

            clone.removeAttribute("id");

            clone.querySelectorAll("[id]").forEach(
                elemento => {

                    elemento.removeAttribute("id");

                }
            );

            return clone;

        }


        function criarClones() {

            removerClones();

            clonePrimeiro = criarClone(
                itens[0]
            );

            cloneUltimo = criarClone(
                itens[total - 1]
            );

            track.prepend(
                cloneUltimo
            );

            track.append(
                clonePrimeiro
            );

        }


        function removerClones() {

            if (clonePrimeiro) {

                clonePrimeiro.remove();

                clonePrimeiro = null;

            }

            if (cloneUltimo) {

                cloneUltimo.remove();

                cloneUltimo = null;

            }

        }


        /* Posiciona a faixa horizontal */

        function aplicarPosicao(
            posicao,
            animar = true
        ) {

            const geracaoAtual =
                ++geracaoPosicao;

            if (
                !animar ||
                movimentoReduzido.matches
            ) {

                track.classList.add(
                    "no-transition"
                );

            } else {

                track.classList.remove(
                    "no-transition"
                );

            }

            track.style.transform =
                `translate3d(-${posicao * 100}%, 0, 0)`;

            if (
                !animar ||
                movimentoReduzido.matches
            ) {

                requestAnimationFrame(() => {

                    requestAnimationFrame(() => {

                        if (
                            geracaoAtual === geracaoPosicao
                        ) {

                            track.classList.remove(
                                "no-transition"
                            );

                        }

                    });

                });

            }

        }


        /* Finaliza a transição sem saltos visíveis */

        function finalizarTransicao() {

            clearTimeout(
                temporizadorTransicao
            );

            temporizadorTransicao = null;

            if (!emTransicao) return;

            if (posicaoAtual === total + 1) {

                posicaoAtual = 1;

                aplicarPosicao(
                    posicaoAtual,
                    false
                );

            } else if (posicaoAtual === 0) {

                posicaoAtual = total;

                aplicarPosicao(
                    posicaoAtual,
                    false
                );

            }

            emTransicao = false;

            programarRotacao();

        }


        /* Avança ou retorna um diferencial */

        function moverDiferencial(direcao) {

            if (
                !modoMobile ||
                emTransicao
            ) {
                return;
            }

            pararRotacao();

            indiceAtual = normalizarIndice(
                indiceAtual + direcao,
                total
            );

            posicaoAtual += direcao;

            atualizarItens();

            emTransicao = true;

            aplicarPosicao(
                posicaoAtual,
                true
            );

            if (movimentoReduzido.matches) {

                finalizarTransicao();

                return;

            }

            temporizadorTransicao = setTimeout(
                finalizarTransicao,
                DURACAO_TRANSICAO + 100
            );

        }


        /* Seleção direta pelos indicadores */

        function selecionarDiferencial(indice) {

            if (
                !modoMobile ||
                emTransicao
            ) {
                return;
            }

            const destino = normalizarIndice(
                indice,
                total
            );

            if (destino === indiceAtual) {

                programarRotacao();

                return;

            }

            if (
                indiceAtual === total - 1 &&
                destino === 0
            ) {

                moverDiferencial(1);

                return;

            }

            if (
                indiceAtual === 0 &&
                destino === total - 1
            ) {

                moverDiferencial(-1);

                return;

            }

            pararRotacao();

            indiceAtual = destino;
            posicaoAtual = destino + 1;

            atualizarItens();

            emTransicao = true;

            aplicarPosicao(
                posicaoAtual,
                true
            );

            if (movimentoReduzido.matches) {

                finalizarTransicao();

                return;

            }

            temporizadorTransicao = setTimeout(
                finalizarTransicao,
                DURACAO_TRANSICAO + 100
            );

        }


        /* Rotação automática */

        function podeRotacionar() {

            return (

                modoMobile &&
                !pausaManual &&
                !mouseSobre &&
                !focoDentro &&
                !tocando &&
                !emTransicao &&
                visivelNaTela &&
                !document.hidden &&
                !movimentoReduzido.matches &&
                !body.classList.contains("menu-aberto")

            );

        }


        function pararRotacao() {

            clearTimeout(
                temporizador
            );

            temporizador = null;

        }


        function programarRotacao() {

            pararRotacao();

            if (!podeRotacionar()) {
                return;
            }

            temporizador = setTimeout(
                () => {

                    temporizador = null;

                    if (podeRotacionar()) {

                        moverDiferencial(1);

                    }

                },
                INTERVALO
            );

        }


        /* Controle discreto de pausa */

        function atualizarBotaoPausa() {

            if (!botaoPausa) return;

            botaoPausa.disabled =
                movimentoReduzido.matches;

            if (movimentoReduzido.matches) {

                botaoPausa.textContent =
                    "Pausado";

                botaoPausa.setAttribute(
                    "aria-label",
                    "Movimento automático desativado"
                );

                return;

            }

            botaoPausa.textContent = pausaManual
                ? "Reproduzir"
                : "Pausar";

            botaoPausa.setAttribute(
                "aria-label",
                pausaManual
                    ? "Retomar diferenciais automáticos"
                    : "Pausar diferenciais automáticos"
            );

        }


        if (botaoPausa) {

            botaoPausa.addEventListener(
                "click",
                () => {

                    pausaManual =
                        !pausaManual;

                    atualizarBotaoPausa();

                    if (pausaManual) {

                        pararRotacao();

                    } else {

                        programarRotacao();

                    }

                }
            );

        }


        /* Alterna entre desktop e mobile */

        function configurarLayout() {

            pararRotacao();

            clearTimeout(
                temporizadorTransicao
            );

            temporizadorTransicao = null;

            emTransicao = false;

            modoMobile =
                mediaMobile.matches;

            geracaoPosicao++;

            track.classList.add(
                "no-transition"
            );

            if (modoMobile) {

                criarClones();

                posicaoAtual =
                    indiceAtual + 1;

                aplicarPosicao(
                    posicaoAtual,
                    false
                );

            } else {

                removerClones();

                track.style.removeProperty(
                    "transform"
                );

                track.classList.remove(
                    "no-transition"
                );

            }

            atualizarItens();
            atualizarBotaoPausa();

            programarRotacao();

        }


        /* Fim da animação horizontal */

        track.addEventListener(
            "transitionend",
            evento => {

                if (
                    evento.target !== track ||
                    evento.propertyName !== "transform"
                ) {
                    return;
                }

                finalizarTransicao();

            }
        );


        /* Clique nos indicadores */

        indicadores.forEach(
            (indicador, indice) => {

                indicador.addEventListener(
                    "click",
                    () => {

                        selecionarDiferencial(
                            indice
                        );

                    }
                );

            }
        );


        /* Pausa durante a interação */

        container.addEventListener(
            "pointerenter",
            evento => {

                if (
                    evento.pointerType !== "mouse"
                ) {
                    return;
                }

                mouseSobre = true;

                pararRotacao();

            }
        );

        container.addEventListener(
            "pointerleave",
            evento => {

                if (
                    evento.pointerType !== "mouse"
                ) {
                    return;
                }

                mouseSobre = false;

                programarRotacao();

            }
        );

        container.addEventListener(
            "focusin",
            () => {

                focoDentro = true;

                pararRotacao();

            }
        );

        container.addEventListener(
            "focusout",
            evento => {

                if (
                    container.contains(
                        evento.relatedTarget
                    )
                ) {
                    return;
                }

                focoDentro = false;

                programarRotacao();

            }
        );


        /* Gestos de toque */

        viewport.addEventListener(
            "touchstart",
            evento => {

                if (
                    !modoMobile ||
                    evento.touches.length !== 1
                ) {
                    return;
                }

                inicioToqueX =
                    evento.touches[0].clientX;

                inicioToqueY =
                    evento.touches[0].clientY;

                tocando = true;

                pararRotacao();

            },
            { passive: true }
        );

        viewport.addEventListener(
            "touchend",
            evento => {

                if (!tocando) return;

                tocando = false;

                const toque =
                    evento.changedTouches[0];

                if (!toque) {

                    programarRotacao();

                    return;

                }

                const distanciaX =
                    toque.clientX - inicioToqueX;

                const distanciaY =
                    toque.clientY - inicioToqueY;

                const gestoHorizontal =

                    Math.abs(distanciaX) > 40 &&

                    Math.abs(distanciaX) >
                        Math.abs(distanciaY) * 1.3;

                if (gestoHorizontal) {

                    moverDiferencial(
                        distanciaX < 0 ? 1 : -1
                    );

                } else {

                    programarRotacao();

                }

            },
            { passive: true }
        );

        viewport.addEventListener(
            "touchcancel",
            () => {

                tocando = false;

                programarRotacao();

            },
            { passive: true }
        );


        /* Navegação por teclado */

        container.addEventListener(
            "keydown",
            evento => {

                if (!modoMobile) return;

                if (evento.key === "ArrowRight") {

                    evento.preventDefault();

                    moverDiferencial(1);

                }

                if (evento.key === "ArrowLeft") {

                    evento.preventDefault();

                    moverDiferencial(-1);

                }

            }
        );


        /* Pausa quando sai da área visível */

        if ("IntersectionObserver" in window) {

            const observador =
                new IntersectionObserver(

                    entradas => {

                        entradas.forEach(
                            entrada => {

                                visivelNaTela =
                                    entrada.isIntersecting;

                                if (visivelNaTela) {

                                    programarRotacao();

                                } else {

                                    pararRotacao();

                                }

                            }
                        );

                    },

                    {
                        threshold: 0.2
                    }

                );

            observador.observe(
                container
            );

        }


        /* Pausa quando a aba fica inativa */

        document.addEventListener(
            "visibilitychange",
            () => {

                if (document.hidden) {

                    pararRotacao();

                } else {

                    programarRotacao();

                }

            }
        );


        /* Observa a abertura do menu */

        if ("MutationObserver" in window) {

            const observadorMenu =
                new MutationObserver(
                    () => {

                        if (
                            body.classList.contains(
                                "menu-aberto"
                            )
                        ) {

                            pararRotacao();

                        } else {

                            programarRotacao();

                        }

                    }
                );

            observadorMenu.observe(
                body,
                {

                    attributes: true,

                    attributeFilter: [
                        "class"
                    ]

                }
            );

        }


        observarMedia(
            mediaMobile,
            configurarLayout
        );

        observarMedia(
            movimentoReduzido,
            configurarLayout
        );

        configurarLayout();

    }


    /* ========================================
       DEPOIMENTOS - COVERFLOW 3D
    ======================================== */

    function iniciarDepoimentos() {

        const grid = document.getElementById(
            "feedbacksGrid"
        );

        const botaoAnterior =
            document.getElementById(
                "feedbackAnterior"
            );

        const botaoProximo =
            document.getElementById(
                "feedbackProximo"
            );

        const dotsContainer =
            document.getElementById(
                "carouselDots"
            );

        const contador =
            document.getElementById(
                "feedbackCounter"
            );

        if (!grid) return;

        const cards = Array.from(
            grid.querySelectorAll(
                ".feedback-card"
            )
        );

        const total = cards.length;

        if (!total) return;

        let indiceAtual = 0;

        let dots = [];

        let inicioX = 0;
        let inicioY = 0;

        let ponteiroAtivo = null;

        let arrastando = false;
        let gestoExecutado = false;

        let bloquearCliqueAte = 0;


        /* Configurações da perspectiva */

        const CONFIG = {

            rotacaoDesktop: 27,
            rotacaoMobile: 23,

            profundidadeDesktop: 115,
            profundidadeMobile: 90,

            escalaLateral: 0.93,
            escalaDistante: 0.84,

            opacidadeLateral: 0.78,
            opacidadeDistante: 0.20

        };


        /* Calcula a posição circular de cada card */

        function calcularDistancia(indice) {

            let distancia =
                indice - indiceAtual;

            const metade =
                total / 2;

            if (distancia > metade) {

                distancia -= total;

            }

            if (distancia < -metade) {

                distancia += total;

            }

            return distancia;

        }


        /* Cria os indicadores */

        function criarIndicadores() {

            if (!dotsContainer) return;

            dotsContainer.replaceChildren();

            dots = [];

            cards.forEach(
                (_, indice) => {

                    const botao =
                        document.createElement(
                            "button"
                        );

                    botao.type =
                        "button";

                    botao.className =
                        "carousel-dot";

                    botao.setAttribute(
                        "aria-label",
                        `Exibir depoimento ${indice + 1}`
                    );

                    botao.setAttribute(
                        "aria-controls",
                        "feedbacksGrid"
                    );

                    botao.addEventListener(
                        "click",
                        () => {

                            selecionarCard(
                                indice
                            );

                        }
                    );

                    dotsContainer.appendChild(
                        botao
                    );

                    dots.push(
                        botao
                    );

                }
            );

        }


        /* Atualiza o contador */

        function atualizarContador() {

            if (!contador) return;

            contador.textContent =

                `${formatarNumero(indiceAtual + 1)}` +

                ` / ${formatarNumero(total)}`;

        }


        /* Atualiza os indicadores ativos */

        function atualizarIndicadores() {

            dots.forEach(
                (dot, indice) => {

                    const ativo =
                        indice === indiceAtual;

                    dot.classList.toggle(
                        "active",
                        ativo
                    );

                    if (ativo) {

                        dot.setAttribute(
                            "aria-current",
                            "true"
                        );

                    } else {

                        dot.removeAttribute(
                            "aria-current"
                        );

                    }

                }
            );

        }


        /* Aplica a perspectiva tridimensional */

        function atualizarCards() {

            const mobile =
                mediaMobile.matches;

            const rotacaoBase = mobile

                ? CONFIG.rotacaoMobile

                : CONFIG.rotacaoDesktop;

            const profundidadeBase = mobile

                ? CONFIG.profundidadeMobile

                : CONFIG.profundidadeDesktop;

            cards.forEach(
                (card, indice) => {

                    const distancia =
                        calcularDistancia(indice);

                    const distanciaAbsoluta =
                        Math.abs(distancia);

                    const ativo =
                        distancia === 0;

                    const distante =
                        distanciaAbsoluta > 1;

                    const deslocamento =
                        limitar(
                            distancia,
                            -2,
                            2
                        );

                    const profundidade =

                        distanciaAbsoluta *
                        profundidadeBase;

                    const rotacao =

                        -deslocamento *
                        rotacaoBase;

                    const escala = ativo

                        ? 1

                        : distante

                            ? CONFIG.escalaDistante

                            : CONFIG.escalaLateral;

                    const opacidade = ativo

                        ? 1

                        : distante

                            ? CONFIG.opacidadeDistante

                            : CONFIG.opacidadeLateral;

                    const camada =

                        total + 2 -
                        distanciaAbsoluta;

                    card.style.setProperty(
                        "--offset",
                        deslocamento
                    );

                    card.style.setProperty(
                        "--depth",
                        profundidade
                    );

                    card.style.setProperty(
                        "--rotation",
                        `${rotacao}deg`
                    );

                    card.style.setProperty(
                        "--scale",
                        escala
                    );

                    card.style.setProperty(
                        "--opacity",
                        opacidade
                    );

                    card.style.setProperty(
                        "--layer",
                        camada
                    );

                    card.classList.toggle(
                        "is-active",
                        ativo
                    );

                    card.classList.toggle(
                        "is-distant",
                        distante
                    );

                    card.setAttribute(
                        "aria-hidden",
                        String(!ativo)
                    );

                }
            );

            atualizarIndicadores();
            atualizarContador();

        }


        /* Seleciona um depoimento */

        function selecionarCard(indice) {

            const destino = normalizarIndice(
                indice,
                total
            );

            if (destino === indiceAtual) {
                return;
            }

            indiceAtual = destino;

            atualizarCards();

        }


        function proximoCard() {

            selecionarCard(
                indiceAtual + 1
            );

        }


        function anteriorCard() {

            selecionarCard(
                indiceAtual - 1
            );

        }


        /* Setas de navegação */

        if (botaoAnterior) {

            botaoAnterior.addEventListener(
                "click",
                anteriorCard
            );

            botaoAnterior.disabled =
                total < 2;

        }

        if (botaoProximo) {

            botaoProximo.addEventListener(
                "click",
                proximoCard
            );

            botaoProximo.disabled =
                total < 2;

        }


        /* Clique nos cartões laterais */

        cards.forEach(
            (card, indice) => {

                card.addEventListener(
                    "click",
                    () => {

                        if (
                            performance.now() <
                            bloquearCliqueAte
                        ) {
                            return;
                        }

                        if (
                            card.classList.contains(
                                "is-distant"
                            )
                        ) {
                            return;
                        }

                        selecionarCard(
                            indice
                        );

                    }
                );

            }
        );


        /* Navegação por teclado */

        grid.addEventListener(
            "keydown",
            evento => {

                switch (evento.key) {

                    case "ArrowRight":

                        evento.preventDefault();

                        proximoCard();

                        break;

                    case "ArrowLeft":

                        evento.preventDefault();

                        anteriorCard();

                        break;

                    case "Home":

                        evento.preventDefault();

                        selecionarCard(0);

                        break;

                    case "End":

                        evento.preventDefault();

                        selecionarCard(
                            total - 1
                        );

                        break;

                }

            }
        );


        /* Início do gesto */

        grid.addEventListener(
            "pointerdown",
            evento => {

                if (
                    !evento.isPrimary ||
                    ponteiroAtivo !== null
                ) {
                    return;
                }

                if (
                    evento.pointerType === "mouse" &&
                    evento.button !== 0
                ) {
                    return;
                }

                inicioX =
                    evento.clientX;

                inicioY =
                    evento.clientY;

                ponteiroAtivo =
                    evento.pointerId;

                arrastando = true;

                gestoExecutado = false;

            }
        );


        /* Detecta o deslizamento horizontal */

        grid.addEventListener(
            "pointermove",
            evento => {

                if (
                    !arrastando ||
                    gestoExecutado ||
                    evento.pointerId !== ponteiroAtivo
                ) {
                    return;
                }

                const distanciaX =
                    evento.clientX - inicioX;

                const distanciaY =
                    evento.clientY - inicioY;

                const movimentoHorizontal =

                    Math.abs(distanciaX) > 55 &&

                    Math.abs(distanciaX) >
                        Math.abs(distanciaY) * 1.3;

                if (!movimentoHorizontal) {
                    return;
                }

                gestoExecutado = true;

                bloquearCliqueAte =
                    performance.now() + 450;

                if (
                    typeof grid.setPointerCapture ===
                    "function"
                ) {

                    try {

                        grid.setPointerCapture(
                            evento.pointerId
                        );

                    } catch {

                        // O gesto continua normalmente.

                    }

                }

                if (distanciaX < 0) {

                    proximoCard();

                } else {

                    anteriorCard();

                }

            }
        );


        /* Finaliza o gesto */

        function finalizarGesto(evento) {

            if (
                evento.pointerId !== ponteiroAtivo
            ) {
                return;
            }

            if (gestoExecutado) {

                bloquearCliqueAte =
                    performance.now() + 350;

            }

            arrastando = false;
            gestoExecutado = false;

            ponteiroAtivo = null;

            if (
                typeof grid.hasPointerCapture ===
                    "function" &&

                grid.hasPointerCapture(
                    evento.pointerId
                )
            ) {

                grid.releasePointerCapture(
                    evento.pointerId
                );

            }

        }


        grid.addEventListener(
            "pointerup",
            finalizarGesto
        );

        grid.addEventListener(
            "pointercancel",
            finalizarGesto
        );

        grid.addEventListener(
            "lostpointercapture",
            finalizarGesto
        );

        window.addEventListener(
            "pointerup",
            finalizarGesto
        );

        window.addEventListener(
            "pointercancel",
            finalizarGesto
        );


        /* Recalcula a perspectiva ao mudar de tela */

        observarMedia(
            mediaMobile,
            atualizarCards
        );


        /* Inicializa o Coverflow */

        grid.setAttribute(
            "role",
            "region"
        );

        grid.setAttribute(
            "aria-roledescription",
            "carrossel"
        );

        cards.forEach(
            (card, indice) => {

                card.setAttribute(
                    "role",
                    "group"
                );

                card.setAttribute(
                    "aria-roledescription",
                    "depoimento"
                );

                card.setAttribute(
                    "aria-label",
                    `${indice + 1} de ${total}`
                );

            }
        );

        criarIndicadores();

        atualizarCards();

        grid.classList.add(
            "coverflow-ready"
        );

    }


    /* ========================================
       ANIMAÇÕES DURANTE A ROLAGEM
    ======================================== */

    function iniciarRevelacoes() {

        const seletores = [

            ".scroll-reveal",
            ".about-image-wrapper",
            ".about-content",
            "#feedbacks .container-topo",
            "#duvidas .container-topo",
            ".secao-faixas .container-topo"

        ];

        const elementos = Array.from(

            new Set(

                document.querySelectorAll(
                    seletores.join(",")
                )

            )

        );

        if (!elementos.length) return;


        /* Evita revelar um elemento dentro de outro */

        const elementosValidos =
            elementos.filter(
                elemento => {

                    if (
                        elemento.closest(
                            ".faixa-bloco"
                        )
                    ) {
                        return false;
                    }

                    const possuiPaiAnimado =
                        elementos.some(
                            outro =>

                                outro !== elemento &&

                                outro.contains(
                                    elemento
                                )

                        );

                    if (possuiPaiAnimado) {

                        elemento.classList.add(
                            "reveal"
                        );

                        return false;

                    }

                    return true;

                }
            );


        /* Revela definitivamente um elemento */

        function revelar(elemento) {

    elemento.classList.add("reveal");

    // Revela o título dos depoimentos
    if (elemento.matches("#feedbacks .container-topo")) {

        elemento.closest("#feedbacks")
            .classList.add("reveal");

    }

    // Revela o título das dúvidas frequentes
    if (elemento.matches("#duvidas .container-topo")) {

        elemento.closest("#duvidas")
            .classList.add("reveal");

    }

    // Revela o título das especialidades
    if (elemento.matches(".secao-faixas .container-topo")) {

        elemento.closest(".secao-faixas")
            .classList.add("ativo");

    }

}


        /* Alternativa sem IntersectionObserver */

        if (
            !("IntersectionObserver" in window) ||
            movimentoReduzido.matches
        ) {

            elementosValidos.forEach(
                revelar
            );

            return;

        }


        /* Observação individual e única */

        const observador =
            new IntersectionObserver(

                entradas => {

                    entradas.forEach(
                        entrada => {

                            if (
                                !entrada.isIntersecting
                            ) {
                                return;
                            }

                            revelar(
                                entrada.target
                            );

                            observador.unobserve(
                                entrada.target
                            );

                        }
                    );

                },

                {

                    root: null,

                    rootMargin:
                        "0px 0px -35px 0px",

                    threshold: 0.01

                }

            );


        /* Elementos já visíveis não devem piscar */

        elementosValidos.forEach(
            elemento => {

                const posicao =
                    elemento.getBoundingClientRect();

                const jaVisivel =

                    posicao.top <
                        window.innerHeight - 35 &&

                    posicao.bottom > 0;

                if (
                    jaVisivel ||
                    posicao.bottom <= 0
                ) {

                    revelar(
                        elemento
                    );

                } else {

                    observador.observe(
                        elemento
                    );

                }

                elemento.addEventListener(
                    "focusin",
                    () => {

                        revelar(
                            elemento
                        );

                        observador.unobserve(
                            elemento
                        );

                    },
                    { once: true }
                );

            }
        );


        /* Respeita mudanças na preferência de movimento */

        observarMedia(
            movimentoReduzido,
            () => {

                if (
                    !movimentoReduzido.matches
                ) {
                    return;
                }

                elementosValidos.forEach(
                    revelar
                );

                observador.disconnect();

            }
        );

    }


    /* ========================================
       ESPECIALIDADES - ENTRADAS ALTERNADAS
    ======================================== */

    function iniciarEspecialidades() {

        const wrapper = document.querySelector(
            ".wrapper-faixas"
        );

        const cards = Array.from(
            document.querySelectorAll(
                ".faixa-bloco"
            )
        );

        if (
            !wrapper ||
            !cards.length
        ) {
            return;
        }


        /* Define a direção de entrada */

        cards.forEach(
            (card, indice) => {

                const entraPelaDireita =
                    indice % 2 === 0;

                card.classList.toggle(
                    "entra-direita",
                    entraPelaDireita
                );

                card.classList.toggle(
                    "entra-esquerda",
                    !entraPelaDireita
                );

            }
        );


        /* Alternativa sem animação */

        if (
            !("IntersectionObserver" in window) ||
            movimentoReduzido.matches
        ) {

            cards.forEach(
                card => {

                    card.classList.add(
                        "ativo"
                    );

                }
            );

            return;

        }


        /*
           Marcadores invisíveis são utilizados
           para observar a posição original dos cards.

           Isso evita que a transformação lateral
           interfira no IntersectionObserver.
        */

        const marcadores = new Map();

        let framePendente = false;

        let observadorTamanho = null;


        /* Revela o card apenas uma vez */

        function revelarCard(card) {

            card.classList.add(
                "ativo"
            );

        }


        /* Observador das posições originais */

        const observador =
            new IntersectionObserver(

                entradas => {

                    entradas.forEach(
                        entrada => {

                            if (
                                !entrada.isIntersecting
                            ) {
                                return;
                            }

                            const card =
                                marcadores.get(
                                    entrada.target
                                );

                            if (card) {

                                revelarCard(
                                    card
                                );

                            }

                            removerMarcador(
                                entrada.target
                            );

                        }
                    );

                },

                {

                    root: null,

                    rootMargin:
                        "0px 0px -45px 0px",

                    threshold: 0

                }

            );


        /* Remove o marcador após a revelação */

        function removerMarcador(marcador) {

            observador.unobserve(
                marcador
            );

            marcadores.delete(
                marcador
            );

            marcador.remove();

            if (
                !marcadores.size &&
                observadorTamanho
            ) {

                observadorTamanho.disconnect();

            }

        }


        /* Atualiza a posição dos marcadores */

        function atualizarMarcadores() {

            framePendente = false;

            marcadores.forEach(
                (card, marcador) => {

                    if (
                        card.classList.contains(
                            "ativo"
                        )
                    ) {

                        removerMarcador(
                            marcador
                        );

                        return;

                    }

                    const posicao =
                        card.offsetTop +

                        Math.min(
                            card.offsetHeight * 0.12,
                            70
                        );

                    marcador.style.top =
                        `${posicao}px`;

                }
            );

        }


        function solicitarAtualizacao() {

            if (
                framePendente ||
                !marcadores.size
            ) {
                return;
            }

            framePendente = true;

            requestAnimationFrame(
                atualizarMarcadores
            );

        }


        /* Cria um marcador para cada especialidade */

        cards.forEach(
            card => {

                const posicao =
                    card.getBoundingClientRect();

                if (
                    posicao.top <
                    window.innerHeight - 45
                ) {

                    revelarCard(
                        card
                    );

                    return;

                }

                const marcador =
                    document.createElement(
                        "span"
                    );

                marcador.setAttribute(
                    "aria-hidden",
                    "true"
                );

                marcador.style.cssText = `

                    position: absolute;
                    left: 50%;
                    width: 1px;
                    height: 1px;
                    opacity: 0;
                    pointer-events: none;

                `;

                wrapper.appendChild(
                    marcador
                );

                marcadores.set(
                    marcador,
                    card
                );

                marcador.style.top =

                    `${card.offsetTop +

                    Math.min(
                        card.offsetHeight * 0.12,
                        70
                    )}px`;

                observador.observe(
                    marcador
                );


                /* Revelação por foco de teclado */

                card.addEventListener(
                    "focusin",
                    () => {

                        revelarCard(
                            card
                        );

                        if (
                            marcadores.has(
                                marcador
                            )
                        ) {

                            removerMarcador(
                                marcador
                            );

                        }

                    },
                    { once: true }
                );

            }
        );


        /* Atualiza após alterações no layout */

        if (
            "ResizeObserver" in window &&
            marcadores.size
        ) {

            observadorTamanho =
                new ResizeObserver(
                    solicitarAtualizacao
                );

            observadorTamanho.observe(
                wrapper
            );

            cards.forEach(
                card => {

                    observadorTamanho.observe(
                        card
                    );

                }
            );

        }

        window.addEventListener(
            "resize",
            solicitarAtualizacao,
            { passive: true }
        );

        window.addEventListener(
            "load",
            solicitarAtualizacao
        );

        if (document.fonts) {

            document.fonts.ready.then(
                solicitarAtualizacao
            );

        }


        /* Movimento reduzido */

        observarMedia(
            movimentoReduzido,
            () => {

                if (
                    !movimentoReduzido.matches
                ) {
                    return;
                }

                cards.forEach(
                    revelarCard
                );

                Array.from(
                    marcadores.keys()
                ).forEach(
                    removerMarcador
                );

                observador.disconnect();

            }
        );

        atualizarMarcadores();

    }


    /* ========================================
       DÚVIDAS FREQUENTES
    ======================================== */

    function iniciarFaq() {

        const perguntas = Array.from(
            document.querySelectorAll(
                ".faq-item"
            )
        );

        if (!perguntas.length) return;


        /* Mantém apenas uma pergunta aberta */

        perguntas.forEach(
            pergunta => {

                pergunta.addEventListener(
                    "toggle",
                    () => {

                        if (!pergunta.open) {
                            return;
                        }

                        perguntas.forEach(
                            outraPergunta => {

                                if (
                                    outraPergunta !== pergunta &&
                                    outraPergunta.open
                                ) {

                                    outraPergunta.open =
                                        false;

                                }

                            }
                        );

                    }
                );

            }
        );

    }


    /* ========================================
       NAVEGAÇÃO INTERNA
    ======================================== */

    function iniciarNavegacaoInterna() {

        const links = document.querySelectorAll(
            'a[href^="#"]'
        );

        links.forEach(
            link => {

                if (
                    link.closest(
                        ".menu-mobile"
                    )
                ) {
                    return;
                }

                link.addEventListener(
                    "click",
                    evento => {

                        if (
                            evento.ctrlKey ||
                            evento.metaKey ||
                            evento.shiftKey ||
                            evento.altKey
                        ) {
                            return;
                        }

                        const href =
                            link.getAttribute(
                                "href"
                            );

                        if (
                            !href ||
                            href === "#"
                        ) {
                            return;
                        }

                        const destino =
                            document.getElementById(
                                href.slice(1)
                            );

                        if (!destino) {
                            return;
                        }

                        evento.preventDefault();

                        destino.scrollIntoView({

                            behavior:
                                movimentoReduzido.matches

                                    ? "instant"

                                    : "smooth",

                            block: "start"

                        });

                        if (
                            window.location.hash !== href
                        ) {

                            history.pushState(
                                null,
                                "",
                                href
                            );

                        }

                    }
                );

            }
        );

    }


    /* ========================================
       EXECUÇÃO DOS MÓDULOS
    ======================================== */

    executarModulo(
        "cabeçalho",
        iniciarCabecalho
    );

    executarModulo(
        "menu mobile",
        iniciarMenuMobile
    );

    executarModulo(
        "depoimentos",
        iniciarDepoimentos
    );

    executarModulo(
        "dúvidas frequentes",
        iniciarFaq
    );

    executarModulo(
        "navegação interna",
        iniciarNavegacaoInterna
    );


    /*
       Estes módulos dependem da classe .js
       para aplicar as animações do CSS.
    */

    const diferenciaisProntos =
        executarModulo(
            "diferenciais da hero",
            iniciarDiferenciais
        );

    const revelacoesProntas =
        executarModulo(
            "animações de rolagem",
            iniciarRevelacoes
        );

    const especialidadesProntas =
        executarModulo(
            "especialidades",
            iniciarEspecialidades
        );


    /* Ativa as animações após a inicialização */

    if (

        diferenciaisProntos &&
        revelacoesProntas &&
        especialidadesProntas

    ) {

        html.classList.add(
            "js"
        );

    } else {

        /*
           Em caso de erro, mantém o conteúdo
           visível em vez de esconder seções.
        */

        html.classList.remove(
            "js"
        );

        const track =
            document.getElementById(
                "heroFeaturesTrack"
            );

        if (track) {

            track.style.removeProperty(
                "transform"
            );

            track.querySelectorAll(
                ".feature-clone"
            ).forEach(
                clone => clone.remove()
            );

            track.querySelectorAll(
                ".feature-item"
            ).forEach(
                item => {

                    item.removeAttribute(
                        "aria-hidden"
                    );

                    item.removeAttribute(
                        "inert"
                    );

                }
            );

        }

    }

}


/* ========================================
   CARREGAMENTO DO DOCUMENTO
======================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        iniciarSite,
        { once: true }
    );

} else {

    iniciarSite();

}