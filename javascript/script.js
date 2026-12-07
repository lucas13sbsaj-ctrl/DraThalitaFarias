"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const html = document.documentElement;
    const body = document.body;

    const $ = (seletor, contexto = document) =>
        contexto.querySelector(seletor);

    const $$ = (seletor, contexto = document) =>
        Array.from(contexto.querySelectorAll(seletor));

    const mobile = window.matchMedia("(max-width: 768px)");
    const menuMobile = window.matchMedia("(max-width: 1100px)");

    const reduzirMovimento = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const normalizar = (indice, total) =>
        ((indice % total) + total) % total;

    const formatar = numero =>
        String(numero).padStart(2, "0");

    /* ========================================
       CABEÇALHO E WHATSAPP
    ======================================== */

    const header = $("header");
    const hero = $(".hero-section");
    const whatsapp = $(".whatsapp-float");

    let limiteWhatsapp = 450;
    let frameScroll = false;

    function atualizarMedidas() {
        limiteWhatsapp = hero
            ? hero.offsetHeight * 0.65
            : 450;

        atualizarCabecalho();
    }

    function atualizarCabecalho() {
        frameScroll = false;

        if (body.classList.contains("menu-aberto")) return;

        const scroll = Math.max(window.scrollY, 0);

        header?.classList.toggle("scrolled", scroll > 30);

        whatsapp?.classList.toggle(
            "show",
            scroll > limiteWhatsapp
        );
    }

    window.addEventListener("scroll", () => {
        if (frameScroll) return;

        frameScroll = true;

        requestAnimationFrame(atualizarCabecalho);
    }, { passive: true });

    window.addEventListener("resize", atualizarMedidas, {
        passive: true
    });

    window.addEventListener("load", atualizarMedidas);

    if (hero && "ResizeObserver" in window) {
        const observadorHero = new ResizeObserver(
            atualizarMedidas
        );

        observadorHero.observe(hero);
    }

    atualizarMedidas();

    /* ========================================
       NAVEGAÇÃO SUAVE
    ======================================== */

    function navegar(destino, href) {
        if (!destino) return;

        destino.scrollIntoView({
            behavior: reduzirMovimento.matches
                ? "instant"
                : "smooth",
            block: "start"
        });

        if (href && location.hash !== href) {
            history.pushState(null, "", href);
        }
    }

    function focarDestino(destino) {
        if (!destino) return;

        if (!destino.hasAttribute("tabindex")) {
            destino.setAttribute("tabindex", "-1");

            destino.addEventListener("blur", () => {
                destino.removeAttribute("tabindex");
            }, { once: true });
        }

        destino.focus({ preventScroll: true });
    }

    /* ========================================
       MENU MOBILE CIRCULAR
    ======================================== */

    function iniciarMenu() {
        const botao = $("#btnMenu");
        const menu = $("#menuMobile");

        if (!botao || !menu) return;

        const links = $$("a[href]", menu);

        let estado = "fechado";
        let scrollAnterior = 0;
        let focoAnterior = null;
        let estilosAnteriores = {};
        let bloqueados = [];
        let finalizarFechamento = null;

        /* Origem da animação circular */

        function atualizarOrigem() {
            const rect = botao.getBoundingClientRect();

            menu.style.setProperty(
                "--menu-x",
                `${rect.left + rect.width / 2}px`
            );

            menu.style.setProperty(
                "--menu-y",
                `${rect.top + rect.height / 2}px`
            );
        }

        /* Bloqueio da rolagem */

        function bloquearPagina() {
            scrollAnterior = window.scrollY;

            const propriedades = [
                "position",
                "top",
                "left",
                "right",
                "width",
                "overflow"
            ];

            estilosAnteriores = Object.fromEntries(
                propriedades.map(prop => [
                    prop,
                    body.style[prop]
                ])
            );

            Object.assign(body.style, {
                position: "fixed",
                top: `-${scrollAnterior}px`,
                left: "0",
                right: "0",
                width: "100%",
                overflow: "hidden"
            });

            bloqueados = Array.from(body.children).filter(el =>
                el !== menu &&
                el !== header &&
                !["SCRIPT", "STYLE", "LINK"].includes(el.tagName) &&
                !el.hasAttribute("inert")
            );

            bloqueados.forEach(el => {
                el.inert = true;
            });
        }

        /* Restauração da rolagem */

        function liberarPagina() {
            Object.assign(body.style, estilosAnteriores);

            bloqueados.forEach(el => {
                el.inert = false;
            });

            bloqueados = [];

            const comportamento = html.style.scrollBehavior;

            html.style.scrollBehavior = "auto";

            window.scrollTo(0, scrollAnterior);

            html.style.scrollBehavior = comportamento;
        }

        /* Abertura */

        function abrir() {
            if (estado !== "fechado" || !menuMobile.matches) {
                return;
            }

            atualizarOrigem();

            estado = "aberto";

            focoAnterior = document.activeElement;

            bloquearPagina();

            body.classList.add("menu-aberto");

            menu.inert = false;

            menu.removeAttribute("aria-hidden");

            menu.classList.add("active");

            botao.classList.add("ativo");

            botao.setAttribute("aria-expanded", "true");

            botao.setAttribute("aria-label", "Fechar menu");

            menu.scrollTop = 0;

            requestAnimationFrame(() => {
                if (estado === "aberto") {
                    links[0]?.focus({
                        preventScroll: true
                    });
                }
            });
        }

        /* Fechamento sem piscadas no cabeçalho */

        function fechar(
            destino = null,
            href = null,
            imediato = false
        ) {
            if (estado !== "aberto") return;

            estado = "fechando";

            botao.focus({ preventScroll: true });

            menu.inert = true;

            menu.setAttribute("aria-hidden", "true");

            botao.setAttribute("aria-expanded", "false");

            let temporizador;

            function concluir() {
                if (estado !== "fechando") return;

                clearTimeout(temporizador);

                menu.removeEventListener(
                    "transitionend",
                    terminou
                );

                finalizarFechamento = null;

                body.classList.remove("menu-aberto");

                botao.classList.remove("ativo");

                botao.setAttribute(
                    "aria-label",
                    "Abrir menu"
                );

                liberarPagina();

                estado = "fechado";

                atualizarCabecalho();

                if (destino) {
                    requestAnimationFrame(() => {
                        navegar(destino, href);

                        focarDestino(destino);
                    });
                } else if (menuMobile.matches) {
                    const foco = focoAnterior?.getClientRects().length
                        ? focoAnterior
                        : botao;

                    foco.focus({
                        preventScroll: true
                    });
                }

                focoAnterior = null;
            }

            function terminou(evento) {
                if (
                    evento.target === menu &&
                    evento.propertyName.includes("clip-path")
                ) {
                    concluir();
                }
            }

            finalizarFechamento = concluir;

            menu.addEventListener(
                "transitionend",
                terminou
            );

            menu.classList.remove("active");

            if (reduzirMovimento.matches || imediato) {
                concluir();
            } else {
                temporizador = setTimeout(
                    concluir,
                    600
                );
            }
        }

        /* Eventos do menu */

        botao.addEventListener("click", () => {
            if (estado === "fechado") {
                abrir();
            } else if (estado === "aberto") {
                fechar();
            }
        });

        links.forEach(link => {
            link.addEventListener("click", evento => {
                const href = link.getAttribute("href");

                if (!href?.startsWith("#")) {
                    fechar();

                    return;
                }

                const destino = document.getElementById(
                    href.slice(1)
                );

                if (!destino) {
                    fechar();

                    return;
                }

                evento.preventDefault();

                fechar(destino, href);
            });
        });

        /* Acessibilidade pelo teclado */

        document.addEventListener("keydown", evento => {
            if (estado === "fechando") {
                if (evento.key === "Tab") {
                    evento.preventDefault();
                }

                return;
            }

            if (estado !== "aberto") return;

            if (evento.key === "Escape") {
                evento.preventDefault();

                fechar();
            }

            if (evento.key !== "Tab") return;

            const primeiro = botao;
            const ultimo = links.at(-1) || botao;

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
        });

        /* Mudança de resolução */

        menuMobile.addEventListener("change", () => {
            if (menuMobile.matches) return;

            if (estado === "aberto") {
                fechar(null, null, true);
            } else if (estado === "fechando") {
                finalizarFechamento?.();
            }
        });

        reduzirMovimento.addEventListener("change", () => {
            if (
                reduzirMovimento.matches &&
                estado === "fechando"
            ) {
                finalizarFechamento?.();
            }
        });

        window.addEventListener("popstate", () => {
            if (estado === "aberto") {
                fechar(null, null, true);
            }
        });
    }

        /* ========================================
       HERO — DIFERENCIAIS AUTOMÁTICOS
    ======================================== */

    function iniciarDiferenciais() {
        const container = $("#heroFeatures");
        const track = $("#heroFeaturesTrack");

        if (!container || !track) return;

        const itens = $$(".feature-item", track);
        const indicadores = $$(".feature-indicator", container);
        const total = itens.length;

        if (total < 2) return;

        const intervalo = 5000;
        const duracao = 650;

        let indice = 0;
        let posicao = 1;
        let timer = null;
        let timerTransicao = null;
        let animando = false;
        let configurado = false;
        let visivel = true;
        let mouseDentro = false;
        let focoDentro = false;
        let tocando = false;
        let inicioToque = null;

        /* Atualização dos indicadores */

        function atualizarIndicadores() {
            indicadores.forEach((indicador, i) => {
                const ativo = i === indice;

                indicador.classList.toggle("is-active", ativo);

                if (ativo) {
                    indicador.setAttribute("aria-current", "true");
                } else {
                    indicador.removeAttribute("aria-current");
                }
            });

            itens.forEach((item, i) => {
                item.classList.toggle("is-active", i === indice);
            });
        }

        /* Controle da rotação automática */

        function cancelarTimer() {
            clearTimeout(timer);
            timer = null;
        }

        function podeRotacionar() {
            return (
                menuMobile.matches &&
                configurado &&
                !reduzirMovimento.matches &&
                !document.hidden &&
                !body.classList.contains("menu-aberto") &&
                !mouseDentro &&
                !focoDentro &&
                !tocando &&
                !animando &&
                visivel
            );
        }

        function agendar() {
            cancelarTimer();

            if (!podeRotacionar()) return;

            timer = setTimeout(() => {
                mover(1);
            }, intervalo);
        }

        /* Posicionamento do carrossel */

        function aplicarPosicao(instantaneo = false) {
            if (instantaneo) {
                track.classList.add("no-transition");
                track.style.transition = "none";
            }

            track.style.transform =
                `translate3d(-${posicao * 100}%, 0, 0)`;

            if (instantaneo) {
                void track.offsetWidth;

                track.style.removeProperty("transition");
                track.classList.remove("no-transition");
            }
        }

        /* Finalização da transição */

        function concluirTransicao() {
            clearTimeout(timerTransicao);

            if (!animando) return;

            animando = false;

            if (posicao === 0) {
                posicao = total;
                aplicarPosicao(true);
            } else if (posicao === total + 1) {
                posicao = 1;
                aplicarPosicao(true);
            }

            atualizarIndicadores();
            agendar();
        }

        /* Movimentação contínua */

        function mover(direcao) {
            if (!configurado || animando) return;

            cancelarTimer();

            indice = normalizar(indice + direcao, total);
            posicao += direcao;

            atualizarIndicadores();

            if (reduzirMovimento.matches) {
                posicao = indice + 1;
                aplicarPosicao(true);
                return;
            }

            animando = true;

            aplicarPosicao();

            timerTransicao = setTimeout(
                concluirTransicao,
                duracao + 100
            );
        }

        /* Seleção pelos indicadores */

        function selecionar(novoIndice) {
            if (!configurado || animando) return;

            novoIndice = normalizar(novoIndice, total);

            if (novoIndice === indice) {
                agendar();
                return;
            }

            cancelarTimer();

            indice = novoIndice;
            posicao = indice + 1;

            atualizarIndicadores();

            if (reduzirMovimento.matches) {
                aplicarPosicao(true);
                return;
            }

            animando = true;

            aplicarPosicao();

            timerTransicao = setTimeout(
                concluirTransicao,
                duracao + 100
            );
        }

        /* Clones para passagem infinita */

        function criarClone(item) {
            const clone = item.cloneNode(true);

            clone.classList.add("feature-clone");
            clone.classList.remove("is-active");
            clone.setAttribute("aria-hidden", "true");
            clone.inert = true;
            clone.removeAttribute("id");

            $$("[id]", clone).forEach(el => {
                el.removeAttribute("id");
            });

            return clone;
        }

        /* Configuração responsiva */

        function configurar() {
            cancelarTimer();
            clearTimeout(timerTransicao);

            animando = false;

            $$(".feature-clone", track).forEach(clone => {
                clone.remove();
            });

            // Desktop: diferenciais estáticos.

            if (!menuMobile.matches) {
                configurado = false;

                track.style.removeProperty("transform");
                track.style.removeProperty("transition");

                itens.forEach(item => {
                    item.classList.remove("is-active");
                });

                return;
            }

            // Tablet e mobile: carrossel automático.

            const primeiro = criarClone(itens[0]);
            const ultimo = criarClone(itens[total - 1]);

            track.prepend(ultimo);
            track.append(primeiro);

            configurado = true;
            indice = normalizar(indice, total);
            posicao = indice + 1;

            aplicarPosicao(true);
            atualizarIndicadores();
            agendar();
        }

        /* Eventos do carrossel */

        track.addEventListener("transitionend", evento => {
            if (
                evento.target === track &&
                evento.propertyName === "transform"
            ) {
                concluirTransicao();
            }
        });

        indicadores.forEach((indicador, i) => {
            indicador.addEventListener("click", () => {
                selecionar(i);
            });
        });

        container.addEventListener("mouseenter", () => {
            if (!window.matchMedia("(hover: hover)").matches) {
                return;
            }

            mouseDentro = true;
            cancelarTimer();
        });

        container.addEventListener("mouseleave", () => {
            mouseDentro = false;
            agendar();
        });

        container.addEventListener("focusin", () => {
            focoDentro = true;
            cancelarTimer();
        });

        container.addEventListener("focusout", evento => {
            if (container.contains(evento.relatedTarget)) {
                return;
            }

            focoDentro = false;
            agendar();
        });

        /* Navegação por gestos */

        container.addEventListener("touchstart", evento => {
            if (!menuMobile.matches) return;

            const toque = evento.changedTouches[0];

            inicioToque = {
                x: toque.clientX,
                y: toque.clientY
            };

            tocando = true;

            cancelarTimer();

        }, { passive: true });

        container.addEventListener("touchend", evento => {
            if (!inicioToque) return;

            const toque = evento.changedTouches[0];

            const x = toque.clientX - inicioToque.x;
            const y = toque.clientY - inicioToque.y;

            inicioToque = null;
            tocando = false;

            if (
                Math.abs(x) > 45 &&
                Math.abs(x) > Math.abs(y) * 1.3
            ) {
                mover(x < 0 ? 1 : -1);
            } else {
                agendar();
            }

        }, { passive: true });

        container.addEventListener("touchcancel", () => {
            inicioToque = null;
            tocando = false;

            agendar();

        }, { passive: true });

        /* Navegação pelo teclado */

        container.addEventListener("keydown", evento => {
            if (!menuMobile.matches) return;

            if (evento.key === "ArrowRight") {
                evento.preventDefault();
                mover(1);
            } else if (evento.key === "ArrowLeft") {
                evento.preventDefault();
                mover(-1);
            }
        });

        /* Suspende a rotação fora da área visível */

        if ("IntersectionObserver" in window) {
            const observador = new IntersectionObserver(
                entradas => {
                    visivel = entradas[0].isIntersecting;

                    if (visivel) {
                        agendar();
                    } else {
                        cancelarTimer();
                    }
                },
                {
                    threshold: 0.1
                }
            );

            observador.observe(container);
        }

        /* Suspende quando a página está oculta */

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                cancelarTimer();
            } else {
                agendar();
            }
        });

        /* Integração com o menu mobile */

        const observadorMenu = new MutationObserver(() => {
            if (body.classList.contains("menu-aberto")) {
                cancelarTimer();
            } else {
                agendar();
            }
        });

        observadorMenu.observe(body, {
            attributes: true,
            attributeFilter: ["class"]
        });

        menuMobile.addEventListener("change", configurar);
        reduzirMovimento.addEventListener("change", configurar);

        configurar();
    }

    /* ========================================
       DEPOIMENTOS — COVERFLOW 3D
    ======================================== */

    function iniciarDepoimentos() {

        const grid = $("#feedbacksGrid");

        if (!grid) return;

        const cards = $$(".feedback-card", grid);

        const anterior = $("#feedbackAnterior");

        const proximo = $("#feedbackProximo");

        const dots = $("#carouselDots");

        const contador = $("#feedbackCounter");

        const total = cards.length;

        if (!total) return;

        let indice = 0;

        let inicio = null;

        let bloquearClique = 0;

        const indicadores = [];

        /* Criação dos indicadores */

        if (dots) {

            dots.replaceChildren();

            cards.forEach((_, i) => {

                const botao = document.createElement("button");

                botao.type = "button";

                botao.className = "carousel-dot";

                botao.setAttribute(
                    "aria-label",
                    `Ver depoimento ${i + 1}`
                );

                botao.addEventListener("click", () => {

                    selecionar(i);

                });

                indicadores.push(botao);

                dots.append(botao);

            });

        }

        /* Posicionamento tridimensional */

        function atualizar() {

            const telaMobile = mobile.matches;

            cards.forEach((card, i) => {

                let offset = i - indice;

                if (offset > total / 2) {

                    offset -= total;

                }

                if (offset < -total / 2) {

                    offset += total;

                }

                const distancia = Math.abs(offset);

                const profundidade = telaMobile
                    ? 90
                    : 115;

                const rotacao = telaMobile
                    ? 23
                    : 27;

                const escala = distancia === 0
                    ? 1
                    : distancia === 1
                        ? 0.93
                        : 0.84;

                const opacidade = distancia === 0
                    ? 1
                    : distancia === 1
                        ? 0.78
                        : 0.20;

                /* Posição horizontal */

                card.style.setProperty(
                    "--offset",
                    offset
                );

                /* Profundidade com unidade correta */

                card.style.setProperty(
                    "--depth",
                    `${-distancia * profundidade}px`
                );

                /* Rotação com unidade correta */

                card.style.setProperty(
                    "--rotation",
                    `${-offset * rotacao}deg`
                );

                /* Escala dos cards */

                card.style.setProperty(
                    "--scale",
                    escala
                );

                /* Opacidade */

                card.style.setProperty(
                    "--opacity",
                    opacidade
                );

                /* Ordem de sobreposição */

                card.style.setProperty(
                    "--layer",
                    total - distancia
                );

                /* Card central */

                card.classList.toggle(
                    "is-active",
                    distancia === 0
                );

                /* Cards distantes */

                card.classList.toggle(
                    "is-distant",
                    distancia > 1
                );

                /* Acessibilidade */

                card.setAttribute(
                    "aria-hidden",
                    distancia === 0 ? "false" : "true"
                );

            });

            /* Atualização dos indicadores */

            indicadores.forEach((indicador, i) => {

                indicador.classList.toggle(
                    "active",
                    i === indice
                );

                if (i === indice) {

                    indicador.setAttribute(
                        "aria-current",
                        "true"
                    );

                } else {

                    indicador.removeAttribute(
                        "aria-current"
                    );

                }

            });

            /* Atualização do contador */

            if (contador) {

                contador.textContent =
                    `${formatar(indice + 1)} / ${formatar(total)}`;

            }

        }

        /* Seleção de depoimento */

        function selecionar(novoIndice) {

            indice = normalizar(
                novoIndice,
                total
            );

            atualizar();

        }

        /* Navegação pelas setas */

        anterior?.addEventListener("click", () => {

            selecionar(indice - 1);

        });

        proximo?.addEventListener("click", () => {

            selecionar(indice + 1);

        });

        /* Seleção dos cards laterais */

        cards.forEach((card, i) => {

            card.addEventListener("click", () => {

                if (performance.now() < bloquearClique) {
                    return;
                }

                if (i !== indice) {

                    selecionar(i);

                }

            });

        });

        /* Navegação por gestos */

        grid.addEventListener("pointerdown", evento => {

            if (!evento.isPrimary) return;

            if (
                evento.pointerType === "mouse" &&
                evento.button !== 0
            ) return;

            inicio = {

                x: evento.clientX,

                y: evento.clientY,

                id: evento.pointerId

            };

        });

        grid.addEventListener("pointermove", evento => {

            if (
                !inicio ||
                evento.pointerId !== inicio.id
            ) return;

            const x = evento.clientX - inicio.x;

            const y = evento.clientY - inicio.y;

            if (
                Math.abs(x) < 55 ||
                Math.abs(x) < Math.abs(y) * 1.3
            ) return;

            inicio = null;

            bloquearClique = performance.now() + 450;

            selecionar(
                indice + (x < 0 ? 1 : -1)
            );

        });

        function finalizarGesto(evento) {

            if (inicio?.id === evento.pointerId) {

                inicio = null;

            }

        }

        window.addEventListener(
            "pointerup",
            finalizarGesto
        );

        window.addEventListener(
            "pointercancel",
            finalizarGesto
        );

        /* Navegação pelo teclado */

        grid.addEventListener("keydown", evento => {

            const destinos = {

                ArrowRight: indice + 1,

                ArrowLeft: indice - 1,

                Home: 0,

                End: total - 1

            };

            if (!(evento.key in destinos)) return;

            evento.preventDefault();

            selecionar(destinos[evento.key]);

        });

        /* Atualização responsiva */

        mobile.addEventListener(
            "change",
            atualizar
        );

        grid.setAttribute(
            "role",
            "region"
        );

        grid.setAttribute(
            "aria-roledescription",
            "carrossel"
        );

        atualizar();

        grid.classList.add("coverflow-ready");

    }

        /* ========================================
       ANIMAÇÕES DURANTE A ROLAGEM
    ======================================== */

    function iniciarRevelacoes() {
        const elementos = $$(`
            .scroll-reveal,
            .about-image-wrapper,
            .about-content,
            #feedbacks .container-topo,
            #duvidas .container-topo,
            .secao-faixas .container-topo
        `).filter(el => !el.closest(".faixa-bloco"));

        /* Revelação única dos elementos */

        function revelar(el) {
            el.classList.add("reveal");

            if (el.matches("#feedbacks .container-topo")) {
                el.closest("#feedbacks")?.classList.add("reveal");
            }

            if (el.matches("#duvidas .container-topo")) {
                el.closest("#duvidas")?.classList.add("reveal");
            }

            if (el.matches(".secao-faixas .container-topo")) {
                el.closest(".secao-faixas")?.classList.add("ativo");
            }
        }

        /* Acessibilidade e compatibilidade */

        if (
            !("IntersectionObserver" in window) ||
            reduzirMovimento.matches
        ) {
            elementos.forEach(revelar);
            return;
        }

        /* Observador de rolagem */

        const observador = new IntersectionObserver(
            entradas => {
                entradas.forEach(entrada => {
                    if (!entrada.isIntersecting) return;

                    revelar(entrada.target);
                    observador.unobserve(entrada.target);
                });
            },
            {
                threshold: 0.01,
                rootMargin: "0px 0px -35px 0px"
            }
        );

        /* Evita animações duplicadas */

        elementos.forEach(el => {
            const possuiPai = elementos.some(outro =>
                outro !== el && outro.contains(el)
            );

            if (possuiPai) {
                revelar(el);
                return;
            }

            const rect = el.getBoundingClientRect();

            if (rect.top < window.innerHeight - 35) {
                revelar(el);
            } else {
                observador.observe(el);
            }

            el.addEventListener("focusin", () => {
                revelar(el);
                observador.unobserve(el);
            }, { once: true });
        });

        /* Preferência por movimento reduzido */

        reduzirMovimento.addEventListener("change", () => {
            if (!reduzirMovimento.matches) return;

            elementos.forEach(revelar);
            observador.disconnect();
        });
    }

    /* ========================================
       ESPECIALIDADES — ENTRADAS LATERAIS
    ======================================== */

    function iniciarEspecialidades() {
        const wrapper = $(".wrapper-faixas");
        const cards = $$(".faixa-bloco");

        if (!wrapper || !cards.length) return;

        /* Direção alternada das animações */

        cards.forEach((card, i) => {
            card.classList.toggle("entra-direita", i % 2 === 0);
            card.classList.toggle("entra-esquerda", i % 2 !== 0);
        });

        /* Compatibilidade e acessibilidade */

        if (
            !("IntersectionObserver" in window) ||
            reduzirMovimento.matches
        ) {
            cards.forEach(card => {
                card.classList.add("ativo");
            });

            return;
        }

        /* Marcadores independentes evitam piscadas */

        const marcadores = new Map();

        let frame = false;
        let observadorTamanho;

        /* Remove marcadores já utilizados */

        function remover(marcador) {
            observador.unobserve(marcador);
            marcadores.delete(marcador);
            marcador.remove();

            if (!marcadores.size) {
                observadorTamanho?.disconnect();
            }
        }

        /* Observador das especialidades */

        const observador = new IntersectionObserver(
            entradas => {
                entradas.forEach(entrada => {
                    if (!entrada.isIntersecting) return;

                    const card = marcadores.get(entrada.target);

                    card?.classList.add("ativo");

                    remover(entrada.target);
                });
            },
            {
                threshold: 0,
                rootMargin: "0px 0px -45px 0px"
            }
        );

        /* Atualiza a posição dos marcadores */

        function atualizarMarcadores() {
            frame = false;

            const medidas = Array.from(
                marcadores,
                ([marcador, card]) => ({
                    marcador,
                    top: card.offsetTop +
                        Math.min(card.offsetHeight * 0.12, 70)
                })
            );

            medidas.forEach(({ marcador, top }) => {
                marcador.style.top = `${top}px`;
            });
        }

        /* Evita cálculos excessivos */

        function solicitarAtualizacao() {
            if (frame || !marcadores.size) return;

            frame = true;

            requestAnimationFrame(atualizarMarcadores);
        }

        /* Criação dos marcadores */

        cards.forEach(card => {
            if (
                card.getBoundingClientRect().top <
                window.innerHeight - 45
            ) {
                card.classList.add("ativo");
                return;
            }

            const marcador = document.createElement("span");

            marcador.setAttribute("aria-hidden", "true");

            marcador.style.cssText = `
                position: absolute;
                left: 50%;
                width: 1px;
                height: 1px;
                opacity: 0;
                pointer-events: none;
            `;

            wrapper.append(marcador);

            marcadores.set(marcador, card);

            card.addEventListener("focusin", () => {
                card.classList.add("ativo");

                if (marcadores.has(marcador)) {
                    remover(marcador);
                }
            }, { once: true });
        });

        atualizarMarcadores();

        marcadores.forEach((_, marcador) => {
            observador.observe(marcador);
        });

        /* Atualização após mudanças de tamanho */

        if (
            "ResizeObserver" in window &&
            marcadores.size
        ) {
            observadorTamanho = new ResizeObserver(
                solicitarAtualizacao
            );

            observadorTamanho.observe(wrapper);

            cards.forEach(card => {
                observadorTamanho.observe(card);
            });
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

        /* Preferência por movimento reduzido */

        reduzirMovimento.addEventListener("change", () => {
            if (!reduzirMovimento.matches) return;

            cards.forEach(card => {
                card.classList.add("ativo");
            });

            Array.from(marcadores.keys()).forEach(remover);

            observador.disconnect();
        });
    }

    /* ========================================
       DÚVIDAS FREQUENTES
    ======================================== */

    function iniciarFaq() {
        const perguntas = $$(".faq-item");

        perguntas.forEach(pergunta => {
            pergunta.addEventListener("toggle", () => {
                if (!pergunta.open) return;

                perguntas.forEach(outra => {
                    if (outra !== pergunta && outra.open) {
                        outra.open = false;
                    }
                });
            });
        });
    }

    /* ========================================
       LINKS INTERNOS
    ======================================== */

    function iniciarLinks() {
        document.addEventListener("click", evento => {
            const link = evento.target.closest('a[href^="#"]');

            if (!link || link.closest(".menu-mobile")) return;

            if (
                evento.defaultPrevented ||
                evento.ctrlKey ||
                evento.metaKey ||
                evento.shiftKey ||
                evento.altKey
            ) return;

            const href = link.getAttribute("href");

            if (!href || href === "#") return;

            const destino = document.getElementById(
                href.slice(1)
            );

            if (!destino) return;

            evento.preventDefault();

            navegar(destino, href);
        });
    }

    function iniciarSeletorUnidades() {
        const secao = document.querySelector("#localizacao");

        if (!secao) return;

        const viewport = secao.querySelector(".unidades-viewport");

        const paineis = Array.from(
            secao.querySelectorAll(".unidade-painel")
        );

        const tabs = Array.from(
            secao.querySelectorAll(".unidade-tab")
        );

        const indicadores = Array.from(
            secao.querySelectorAll(".unidade-indicador")
        );

        const anterior = secao.querySelector(".unidade-anterior");
        const proxima = secao.querySelector(".unidade-proxima");
        const contador = secao.querySelector("#unidadeAtual");

        if (!viewport || paineis.length < 2) return;

        /* Evita inicialização duplicada */

        if (viewport.dataset.inicializado === "true") return;

        viewport.dataset.inicializado = "true";

        let unidadeAtual = 0;
        let toqueInicialX = 0;
        let toqueInicialY = 0;
        let toqueAtivo = false;

        const controles = [...tabs, ...indicadores];

        /* Atualiza os controles */

        function atualizarControles() {
            controles.forEach(controle => {
                const ativo =
                    Number(controle.dataset.unidade) === unidadeAtual;

                controle.classList.toggle("is-active", ativo);
                controle.setAttribute("aria-pressed", String(ativo));
            });

            if (contador) {
                contador.textContent = formatar(unidadeAtual + 1);
            }
        }

        /* Exibe a unidade selecionada */

        function selecionarUnidade(indice, direcao) {
            const total = paineis.length;

            if (!Number.isInteger(indice)) return;

            const novoIndice = normalizar(indice, total);

            if (novoIndice === unidadeAtual) return;

            const sentido = direcao || (
                novoIndice > unidadeAtual ? 1 : -1
            );

            paineis.forEach(painel => {
                painel.hidden = true;

                painel.classList.remove(
                    "is-active",
                    "entrada-direita",
                    "entrada-esquerda"
                );
            });

            unidadeAtual = novoIndice;

            const painelAtual = paineis[unidadeAtual];

            painelAtual.hidden = false;

            painelAtual.classList.add(
                "is-active",
                sentido > 0
                    ? "entrada-direita"
                    : "entrada-esquerda"
            );

            atualizarControles();
        }

        /* Seleção pelos nomes das clínicas e indicadores */

        controles.forEach(controle => {
            controle.addEventListener("click", () => {
                selecionarUnidade(
                    Number(controle.dataset.unidade)
                );
            });
        });

        /* Setas de navegação */

        anterior?.addEventListener("click", () => {
            selecionarUnidade(unidadeAtual - 1, -1);
        });

        proxima?.addEventListener("click", () => {
            selecionarUnidade(unidadeAtual + 1, 1);
        });

        /* Navegação pelo teclado */

        const seletor = secao.querySelector(".unidades-seletor");

        seletor?.addEventListener("keydown", evento => {
            if (
                evento.key !== "ArrowRight" &&
                evento.key !== "ArrowLeft"
            ) return;

            evento.preventDefault();

            const direcao =
                evento.key === "ArrowRight" ? 1 : -1;

            selecionarUnidade(
                unidadeAtual + direcao,
                direcao
            );

            tabs[unidadeAtual]?.focus();
        });

        /* Gesto de deslizar no celular */

        viewport.addEventListener("touchstart", evento => {
            toqueAtivo = false;

            if (evento.touches.length !== 1) return;

            // Permite deslizar apenas sobre as fotografias.
            // Assim, não interfere no Google Maps.

            if (!evento.target.closest(".localizacao-galeria")) {
                return;
            }

            toqueInicialX = evento.touches[0].clientX;
            toqueInicialY = evento.touches[0].clientY;

            toqueAtivo = true;

        }, { passive: true });

        viewport.addEventListener("touchend", evento => {
            if (!toqueAtivo) return;

            toqueAtivo = false;

            if (!evento.changedTouches.length) return;

            const toqueFinalX = evento.changedTouches[0].clientX;
            const toqueFinalY = evento.changedTouches[0].clientY;

            const distanciaX = toqueFinalX - toqueInicialX;
            const distanciaY = toqueFinalY - toqueInicialY;

            // Ignora movimentos verticais e gestos muito curtos.

            if (
                Math.abs(distanciaX) < 55 ||
                Math.abs(distanciaX) < Math.abs(distanciaY) * 1.4
            ) return;

            const direcao = distanciaX < 0 ? 1 : -1;

            selecionarUnidade(
                unidadeAtual + direcao,
                direcao
            );

        }, { passive: true });

        viewport.addEventListener("touchcancel", () => {
            toqueAtivo = false;
        }, { passive: true });

        /* Estado inicial */

        paineis.forEach((painel, indice) => {
            painel.hidden = indice !== unidadeAtual;

            painel.classList.toggle(
                "is-active",
                indice === unidadeAtual
            );
        });

        atualizarControles();
    }

    /* ========================================
       EXECUÇÃO DOS MÓDULOS
    ======================================== */

    const modulos = [
        iniciarMenu,
        iniciarDiferenciais,
        iniciarDepoimentos,
        iniciarRevelacoes,
        iniciarEspecialidades,
        iniciarFaq,
        iniciarLinks,
        iniciarSeletorUnidades
    ];

    let sucesso = true;

    modulos.forEach(modulo => {
        try {
            modulo();
        } catch (erro) {
            sucesso = false;

            console.error(
                `Erro em ${modulo.name}:`,
                erro
            );
        }
    });

    /* Evita esconder conteúdo caso algum módulo falhe */

    html.classList.toggle("js", sucesso);

});