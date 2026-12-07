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
    const heroMobile = window.matchMedia("(max-width: 1100px)");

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
        const observadorHero = new ResizeObserver(atualizarMedidas);

        observadorHero.observe(hero);
    }

    atualizarMedidas();


    /* ========================================
       NAVEGAÇÃO SUAVE
    ======================================== */

    function navegar(destino, href) {
        if (!destino) return;

        destino.scrollIntoView({
            behavior: reduzirMovimento.matches ? "instant" : "smooth",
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

        /* Origem da expansão circular */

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

        /* Bloqueia a rolagem */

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
                propriedades.map(prop => [prop, body.style[prop]])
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

            bloqueados.forEach(el => el.inert = true);
        }

        /* Restaura a rolagem */

        function liberarPagina() {
            Object.assign(body.style, estilosAnteriores);

            bloqueados.forEach(el => el.inert = false);

            bloqueados = [];

            const comportamento = html.style.scrollBehavior;

            html.style.scrollBehavior = "auto";

            window.scrollTo(0, scrollAnterior);

            html.style.scrollBehavior = comportamento;
        }

        /* Abre o menu */

        function abrir() {
            if (estado !== "fechado" || !menuMobile.matches) return;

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
                    links[0]?.focus({ preventScroll: true });
                }
            });
        }

        /* Fecha o menu sem piscar o cabeçalho */

        function fechar(destino = null, href = null, imediato = false) {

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

                menu.removeEventListener("transitionend", terminou);

                finalizarFechamento = null;

                body.classList.remove("menu-aberto");

                botao.classList.remove("ativo");
                botao.setAttribute("aria-label", "Abrir menu");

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

                    foco.focus({ preventScroll: true });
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

            menu.addEventListener("transitionend", terminou);

            menu.classList.remove("active");

            if (reduzirMovimento.matches || imediato) {
                concluir();

            } else {

                // Segurança caso a transição não dispare o evento.

                temporizador = setTimeout(concluir, 850);
            }
        }

        botao.addEventListener("click", () => {
            if (estado === "fechado") abrir();
            else if (estado === "aberto") fechar();
        });

        links.forEach(link => {
            link.addEventListener("click", evento => {

                const href = link.getAttribute("href");

                if (!href?.startsWith("#")) {
                    fechar();
                    return;
                }

                const destino = document.getElementById(href.slice(1));

                if (!destino) {
                    fechar();
                    return;
                }

                evento.preventDefault();

                fechar(destino, href);
            });
        });

        /* Navegação por teclado */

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
                return;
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

        menuMobile.addEventListener("change", () => {
            if (menuMobile.matches) return;

            if (estado === "aberto") {
                fechar(null, null, true);

            } else if (estado === "fechando") {
                finalizarFechamento?.();
            }
        });

        window.addEventListener("popstate", () => {
            if (estado === "aberto") {
                fechar(null, null, true);

            } else if (estado === "fechando") {
                finalizarFechamento?.();
            }
        });

        reduzirMovimento.addEventListener("change", () => {
            if (reduzirMovimento.matches && estado === "fechando") {
                finalizarFechamento?.();
            }
        });

        menu.inert = true;
        menu.setAttribute("aria-hidden", "true");
    }


    /* ========================================
       DIFERENCIAIS DA HERO
       TABLET E MOBILE
    ======================================== */

    function iniciarDiferenciais() {

        const container = $("#heroFeatures");
        const track = $("#heroFeaturesTrack");
        const pausa = $("#featurePause");

        if (!container || !track) return;

        const viewport = $(".hero-features-viewport", container);
        const itens = $$(".feature-item", track);
        const indicadores = $$(".feature-indicator", container);

        const total = itens.length;

        if (!viewport || total < 2) return;

        let indice = 0;
        let posicao = 1;

        let timer = null;
        let timerTransicao = null;

        let animando = false;
        let pausado = false;
        let visivel = true;
        let interagindo = false;
        let mouseSobre = false;
        let focoDentro = false;

        let inicioX = 0;
        let inicioY = 0;
        let geracao = 0;

        /* Atualiza o diferencial ativo */

        function atualizar() {

            itens.forEach((item, i) => {
                const ativo = i === indice;

                item.classList.toggle("is-active", ativo);

                item.inert = heroMobile.matches && !ativo;

                if (heroMobile.matches) {
                    item.setAttribute("aria-hidden", String(!ativo));

                } else {
                    item.removeAttribute("aria-hidden");
                }
            });

            indicadores.forEach((indicador, i) => {
                indicador.classList.toggle("is-active", i === indice);

                if (i === indice) {
                    indicador.setAttribute("aria-current", "true");

                } else {
                    indicador.removeAttribute("aria-current");
                }
            });
        }

        /* Deslocamento horizontal */

        function posicionar(animar = true) {

            const atual = ++geracao;

            const semAnimacao =
                !animar || reduzirMovimento.matches;

            track.classList.toggle("no-transition", semAnimacao);

            track.style.transform =
                `translate3d(-${posicao * 100}%, 0, 0)`;

            if (semAnimacao) {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        if (atual === geracao) {
                            track.classList.remove("no-transition");
                        }
                    });
                });
            }
        }

        function parar() {
            clearTimeout(timer);
            timer = null;
        }

        /* Condições para reprodução automática */

        function podeRotacionar() {
            return heroMobile.matches &&
                !pausado &&
                !animando &&
                !interagindo &&
                !mouseSobre &&
                !focoDentro &&
                visivel &&
                !document.hidden &&
                !reduzirMovimento.matches &&
                !body.classList.contains("menu-aberto");
        }

        function programar() {
            parar();

            if (!podeRotacionar()) return;

            timer = setTimeout(() => {
                if (podeRotacionar()) mover(1);
            }, 5000);
        }

        /* Finaliza a transição e mantém o loop */

        function finalizar() {
            clearTimeout(timerTransicao);

            if (!animando) return;

            if (posicao === 0) {
                posicao = total;
                posicionar(false);

            } else if (posicao === total + 1) {
                posicao = 1;
                posicionar(false);
            }

            animando = false;

            programar();
        }

        function animarPara(novaPosicao, novoIndice) {

            if (!heroMobile.matches || animando) return;

            parar();

            posicao = novaPosicao;
            indice = novoIndice;
            animando = true;

            atualizar();
            posicionar();

            if (reduzirMovimento.matches) {
                finalizar();

            } else {
                timerTransicao = setTimeout(finalizar, 750);
            }
        }

        function mover(direcao) {
            animarPara(
                posicao + direcao,
                normalizar(indice + direcao, total)
            );
        }

        function selecionar(i) {
            if (i === indice) return;

            if (indice === total - 1 && i === 0) {
                mover(1);

            } else if (indice === 0 && i === total - 1) {
                mover(-1);

            } else {
                animarPara(i + 1, i);
            }
        }

        /* Clones para o carrossel infinito */

        function criarClone(item) {

            const clone = item.cloneNode(true);

            clone.classList.add("feature-clone");
            clone.classList.remove("is-active");

            clone.inert = true;

            clone.setAttribute("aria-hidden", "true");

            clone.removeAttribute("id");

            $$("[id]", clone).forEach(el => {
                el.removeAttribute("id");
            });

            return clone;
        }

        function atualizarPausa() {
            if (!pausa) return;

            pausa.disabled = reduzirMovimento.matches;

            pausa.textContent = reduzirMovimento.matches
                ? "Pausado"
                : pausado ? "Reproduzir" : "Pausar";

            pausa.setAttribute(
                "aria-label",
                pausado
                    ? "Retomar diferenciais automáticos"
                    : "Pausar diferenciais automáticos"
            );
        }

        /* Configuração responsiva */

        function configurar() {

            parar();

            clearTimeout(timerTransicao);

            animando = false;

            geracao++;

            $$(".feature-clone", track).forEach(el => el.remove());

            if (heroMobile.matches) {

                track.prepend(criarClone(itens[total - 1]));
                track.append(criarClone(itens[0]));

                posicao = indice + 1;

                posicionar(false);

            } else {

                track.classList.add("no-transition");
                track.style.removeProperty("transform");
            }

            atualizar();
            atualizarPausa();
            programar();
        }

        track.addEventListener("transitionend", evento => {
            if (
                evento.target === track &&
                evento.propertyName === "transform"
            ) {
                finalizar();
            }
        });

        indicadores.forEach((botao, i) => {
            botao.addEventListener("click", () => selecionar(i));
        });

        pausa?.addEventListener("click", () => {
            pausado = !pausado;

            atualizarPausa();
            programar();
        });

        /* Pausa durante interação */

        container.addEventListener("pointerenter", evento => {
            if (evento.pointerType !== "mouse") return;

            mouseSobre = true;
            parar();
        });

        container.addEventListener("pointerleave", evento => {
            if (evento.pointerType !== "mouse") return;

            mouseSobre = false;
            programar();
        });

        container.addEventListener("focusin", () => {
            focoDentro = true;
            parar();
        });

        container.addEventListener("focusout", evento => {
            if (container.contains(evento.relatedTarget)) return;

            focoDentro = false;
            programar();
        });

        /* Gestos de toque */

        viewport.addEventListener("touchstart", evento => {
            if (!heroMobile.matches || evento.touches.length !== 1) return;

            inicioX = evento.touches[0].clientX;
            inicioY = evento.touches[0].clientY;

            interagindo = true;

            parar();

        }, { passive: true });

        viewport.addEventListener("touchend", evento => {

            if (!interagindo) return;

            interagindo = false;

            const toque = evento.changedTouches[0];

            if (!toque) {
                programar();
                return;
            }

            const x = toque.clientX - inicioX;
            const y = toque.clientY - inicioY;

            if (
                Math.abs(x) > 40 &&
                Math.abs(x) > Math.abs(y) * 1.3
            ) {
                mover(x < 0 ? 1 : -1);

            } else {
                programar();
            }

        }, { passive: true });

        viewport.addEventListener("touchcancel", () => {
            interagindo = false;
            programar();

        }, { passive: true });

        container.addEventListener("keydown", evento => {
            if (!heroMobile.matches) return;

            if (evento.key === "ArrowRight") {
                evento.preventDefault();
                mover(1);

            } else if (evento.key === "ArrowLeft") {
                evento.preventDefault();
                mover(-1);
            }
        });

        /* Pausa quando estiver fora da tela */

        if ("IntersectionObserver" in window) {

            const observador = new IntersectionObserver(([entrada]) => {
                visivel = entrada.isIntersecting;

                programar();

            }, { threshold: 0.2 });

            observador.observe(container);
        }

        document.addEventListener("visibilitychange", programar);

        new MutationObserver(programar).observe(body, {
            attributes: true,
            attributeFilter: ["class"]
        });

        heroMobile.addEventListener("change", configurar);

        reduzirMovimento.addEventListener("change", configurar);

        configurar();
    }


    /* ========================================
       DEPOIMENTOS - COVERFLOW 3D
    ======================================== */

    function iniciarDepoimentos() {

        const grid = $("#feedbacksGrid");

        if (!grid) return;

        const cards = $$(".feedback-card", grid);
        const anterior = $("#feedbackAnterior");
        const proximo = $("#feedbackProximo");
        const containerDots = $("#carouselDots");
        const contador = $("#feedbackCounter");

        const total = cards.length;

        if (!total) return;

        let indice = 0;
        let inicio = null;
        let bloquearClique = 0;

        const dots = [];

        /* Atualiza posição, profundidade e rotação */

        function atualizar() {

            const rotacao = mobile.matches ? 23 : 27;
            const profundidade = mobile.matches ? 90 : 115;

            cards.forEach((card, i) => {

                let offset = i - indice;

                if (offset > total / 2) offset -= total;
                if (offset < -total / 2) offset += total;

                const distancia = Math.abs(offset);
                const ativo = distancia === 0;

                const escala = ativo
                    ? 1
                    : distancia === 1 ? 0.93 : 0.84;

                const opacidade = ativo
                    ? 1
                    : distancia === 1 ? 0.78 : 0.20;

                card.style.setProperty("--offset", offset);

                card.style.setProperty(
                    "--depth",
                    `${-distancia * profundidade}px`
                );

                card.style.setProperty(
                    "--rotation",
                    `${-offset * rotacao}deg`
                );

                card.style.setProperty("--scale", escala);
                card.style.setProperty("--opacity", opacidade);
                card.style.setProperty("--layer", total - distancia);

                card.classList.toggle("is-active", ativo);
                card.classList.toggle("is-distant", distancia > 1);

                card.setAttribute(
                    "aria-hidden",
                    String(!ativo)
                );
            });

            dots.forEach((dot, i) => {
                dot.classList.toggle("active", i === indice);

                if (i === indice) {
                    dot.setAttribute("aria-current", "true");

                } else {
                    dot.removeAttribute("aria-current");
                }
            });

            if (contador) {
                contador.textContent =
                    `${formatar(indice + 1)} / ${formatar(total)}`;
            }
        }

        function selecionar(novoIndice) {
            indice = normalizar(novoIndice, total);
            atualizar();
        }

        /* Indicadores */

        if (containerDots) {

            containerDots.replaceChildren();

            cards.forEach((_, i) => {

                const dot = document.createElement("button");

                dot.type = "button";
                dot.className = "carousel-dot";

                dot.setAttribute(
                    "aria-label",
                    `Exibir depoimento ${i + 1}`
                );

                dot.addEventListener("click", () => selecionar(i));

                containerDots.append(dot);

                dots.push(dot);
            });
        }

        /* Navegação pelas setas */

        anterior?.addEventListener("click", () => {
            selecionar(indice - 1);
        });

        proximo?.addEventListener("click", () => {
            selecionar(indice + 1);
        });

        /* Clique nos cards laterais */

        cards.forEach((card, i) => {

            card.addEventListener("click", () => {

                if (performance.now() < bloquearClique) return;

                selecionar(i);
            });
        });

        /* Deslizar os depoimentos */

        grid.addEventListener("pointerdown", evento => {

            if (!evento.isPrimary) return;

            if (evento.pointerType === "mouse" && evento.button !== 0) {
                return;
            }

            inicio = {
                x: evento.clientX,
                y: evento.clientY,
                id: evento.pointerId
            };
        });

        grid.addEventListener("pointermove", evento => {

            if (!inicio || evento.pointerId !== inicio.id) return;

            const x = evento.clientX - inicio.x;
            const y = evento.clientY - inicio.y;

            if (
                Math.abs(x) < 55 ||
                Math.abs(x) < Math.abs(y) * 1.3
            ) return;

            inicio = null;

            bloquearClique = performance.now() + 450;

            selecionar(indice + (x < 0 ? 1 : -1));
        });

        function finalizarGesto(evento) {
            if (inicio?.id === evento.pointerId) {
                inicio = null;
            }
        }

        window.addEventListener("pointerup", finalizarGesto);
        window.addEventListener("pointercancel", finalizarGesto);

        /* Acessibilidade por teclado */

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

        mobile.addEventListener("change", atualizar);

        grid.setAttribute("role", "region");
        grid.setAttribute("aria-roledescription", "carrossel");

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

        if (
            !("IntersectionObserver" in window) ||
            reduzirMovimento.matches
        ) {
            elementos.forEach(revelar);
            return;
        }

        const observador = new IntersectionObserver(entradas => {

            entradas.forEach(entrada => {

                if (!entrada.isIntersecting) return;

                revelar(entrada.target);

                observador.unobserve(entrada.target);
            });

        }, {
            threshold: 0.01,
            rootMargin: "0px 0px -35px 0px"
        });

        elementos.forEach(el => {

            // Evita animações duplicadas em elementos internos.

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

        reduzirMovimento.addEventListener("change", () => {

            if (!reduzirMovimento.matches) return;

            elementos.forEach(revelar);

            observador.disconnect();
        });
    }


    /* ========================================
       ESPECIALIDADES
       ENTRADAS LATERAIS ALTERNADAS
    ======================================== */

    function iniciarEspecialidades() {

        const wrapper = $(".wrapper-faixas");
        const cards = $$(".faixa-bloco");

        if (!wrapper || !cards.length) return;

        cards.forEach((card, i) => {

            card.classList.toggle(
                "entra-direita",
                i % 2 === 0
            );

            card.classList.toggle(
                "entra-esquerda",
                i % 2 !== 0
            );
        });

        if (
            !("IntersectionObserver" in window) ||
            reduzirMovimento.matches
        ) {
            cards.forEach(card => card.classList.add("ativo"));
            return;
        }

        /* Marcadores independentes para evitar piscadas */

        const marcadores = new Map();

        let frame = false;
        let observadorTamanho;

        function remover(marcador) {

            observador.unobserve(marcador);

            marcadores.delete(marcador);

            marcador.remove();

            if (!marcadores.size) {
                observadorTamanho?.disconnect();
            }
        }

        const observador = new IntersectionObserver(entradas => {

            entradas.forEach(entrada => {

                if (!entrada.isIntersecting) return;

                const card = marcadores.get(entrada.target);

                card?.classList.add("ativo");

                remover(entrada.target);
            });

        }, {
            threshold: 0,
            rootMargin: "0px 0px -45px 0px"
        });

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

        function solicitarAtualizacao() {

            if (frame || !marcadores.size) return;

            frame = true;

            requestAnimationFrame(atualizarMarcadores);
        }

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

        if ("ResizeObserver" in window && marcadores.size) {

            observadorTamanho =
                new ResizeObserver(solicitarAtualizacao);

            observadorTamanho.observe(wrapper);

            cards.forEach(card => {
                observadorTamanho.observe(card);
            });
        }

        window.addEventListener("resize", solicitarAtualizacao, {
            passive: true
        });

        window.addEventListener("load", solicitarAtualizacao);

        document.fonts?.ready.then(solicitarAtualizacao);

        reduzirMovimento.addEventListener("change", () => {

            if (!reduzirMovimento.matches) return;

            cards.forEach(card => card.classList.add("ativo"));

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

            const destino = document.getElementById(href.slice(1));

            if (!destino) return;

            evento.preventDefault();

            navegar(destino, href);
        });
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
        iniciarLinks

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

    // Evita esconder conteúdo caso algum módulo falhe.

    html.classList.toggle("js", sucesso);

});