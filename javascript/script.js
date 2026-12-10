"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const html = document.documentElement;
    const body = document.body;
    const $ = (seletor, contexto = document) => contexto.querySelector(seletor);
    const $$ = (seletor, contexto = document) => Array.from(contexto.querySelectorAll(seletor));
    const mobile = matchMedia("(max-width: 768px)");
    const menuMobile = matchMedia("(max-width: 1100px)");
    const reduzirMovimento = matchMedia("(prefers-reduced-motion: reduce)");
    const hover = matchMedia("(hover: hover)");
    const normalizar = (i, total) => ((i % total) + total) % total;
    const formatar = n => String(n).padStart(2, "0");
    const passivo = { passive: true };
    const header = $("header");
    const hero = $(".hero-section");
    const whatsapp = $(".whatsapp-float");

    // Cabeçalho e WhatsApp: uma atualização por quadro.
    function iniciarCabecalho() {
        let limite = 450;
        let frame = false;

        function atualizar() {
            frame = false;

            if (body.classList.contains("menu-aberto")) return;

            const scroll = Math.max(scrollY, 0);

            header?.classList.toggle("scrolled", scroll > 30);
            whatsapp?.classList.toggle("show", scroll > limite);
        }

        function medir() {
            limite = hero ? hero.offsetHeight * .65 : 450;
            atualizar();
        }

        window.addEventListener("scroll", () => {
            if (frame) return;

            frame = true;
            requestAnimationFrame(atualizar);

        }, passivo);

        window.addEventListener("resize", medir, passivo);
        window.addEventListener("load", medir);

        document.addEventListener("menu:alterado", atualizar);

        if (hero && "ResizeObserver" in window) {
            new ResizeObserver(medir).observe(hero);
        }

        medir();
    }


    // Navegação e foco compartilhados pelo menu e pelos links internos.
    function navegar(destino, href) {
        destino.scrollIntoView({
            behavior: reduzirMovimento.matches ? "instant" : "smooth",
            block: "start"
        });

        if (href && location.hash !== href) {
            history.pushState(null, "", href);
        }

        if (!destino.hasAttribute("tabindex")) {
            destino.setAttribute("tabindex", "-1");

            destino.addEventListener("blur", () => {
                destino.removeAttribute("tabindex");
            }, { once: true });
        }

        destino.focus({ preventScroll: true });
    }

    function destinoDoLink(link) {
        const href = link.getAttribute("href");

        if (!href?.startsWith("#") || href.length < 2) {
            return null;
        }

        try {
            return document.getElementById(
                decodeURIComponent(href.slice(1))
            );
        } catch {
            return null;
        }
    }

    function cliqueModificado(e) {
        return (
            e.defaultPrevented ||
            e.button !== 0 ||
            e.ctrlKey ||
            e.metaKey ||
            e.shiftKey ||
            e.altKey
        );
    }

    function atualizarIndicador(el, ativo, classe = "is-active") {
        el.classList.toggle(classe, ativo);

        if (ativo) {
            el.setAttribute("aria-current", "true");
        } else {
            el.removeAttribute("aria-current");
        }
    }

    function avisarMenu() {
        document.dispatchEvent(new Event("menu:alterado"));
    }


    // Menu circular: mantém a animação e a restauração da rolagem.
    function iniciarMenu() {
        const botao = $("#btnMenu");
        const menu = $("#menuMobile");

        if (!botao || !menu) return;

        const links = $$("a[href]", menu);

        let estado = "fechado";
        let scrollAnterior = 0;
        let focoAnterior;
        let estilosAnteriores = {};
        let bloqueados = [];
        let finalizarFechamento;

        function bloquearPagina() {
            scrollAnterior = scrollY;

            const props = [
                "position",
                "top",
                "left",
                "right",
                "width",
                "overflow"
            ];

            estilosAnteriores = Object.fromEntries(
                props.map(p => [p, body.style[p]])
            );

            Object.assign(body.style, {
                position: "fixed",
                top: `-${scrollAnterior}px`,
                left: "0",
                right: "0",
                width: "100%",
                overflow: "hidden"
            });

            const candidatos = [
                ...body.children,
                ...$$(
                    ".header-container > :not(#btnMenu)",
                    header || document
                )
            ];

            bloqueados = candidatos.filter(el =>
                el !== header &&
                el !== menu &&
                !el.contains(botao) &&
                !["SCRIPT", "STYLE", "LINK", "NOSCRIPT"].includes(el.tagName) &&
                !el.inert
            );

            bloqueados.forEach(el => {
                el.inert = true;
            });
        }

        function liberarPagina() {
            Object.assign(body.style, estilosAnteriores);

            bloqueados.forEach(el => {
                el.inert = false;
            });

            bloqueados = [];

            const anterior = html.style.scrollBehavior;

            html.style.scrollBehavior = "auto";
            scrollTo(0, scrollAnterior);
            html.style.scrollBehavior = anterior;
        }

        function abrir() {
            if (estado !== "fechado" || !menuMobile.matches) return;

            const rect = botao.getBoundingClientRect();

            menu.style.setProperty(
                "--menu-x",
                `${rect.left + rect.width / 2}px`
            );

            menu.style.setProperty(
                "--menu-y",
                `${rect.top + rect.height / 2}px`
            );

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

            avisarMenu();

            requestAnimationFrame(() => {
                if (estado === "aberto") {
                    links[0]?.focus({ preventScroll: true });
                }
            });
        }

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

            let timer;

            function concluir() {
                if (estado !== "fechando") return;

                clearTimeout(timer);

                menu.removeEventListener(
                    "transitionend",
                    terminou
                );

                finalizarFechamento = null;

                body.classList.remove("menu-aberto");

                botao.classList.remove("ativo");
                botao.setAttribute("aria-label", "Abrir menu");

                liberarPagina();

                estado = "fechado";

                avisarMenu();

                if (destino) {
                    requestAnimationFrame(() => {
                        navegar(destino, href);
                    });

                } else if (menuMobile.matches) {
                    const foco = focoAnterior?.getClientRects().length
                        ? focoAnterior
                        : botao;

                    foco.focus({ preventScroll: true });

                } else {
                    $(".logo-link", header || document)
                        ?.focus({ preventScroll: true });
                }

                focoAnterior = null;
            }

            function terminou(e) {
                if (
                    e.target === menu &&
                    e.propertyName.includes("clip-path")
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
                timer = setTimeout(concluir, 600);
            }
        }

        botao.addEventListener("click", () => {
            if (estado === "fechado") {
                abrir();
            } else if (estado === "aberto") {
                fechar();
            }
        });

        menu.addEventListener("click", e => {
            const link = e.target.closest("a[href]");

            if (!link || cliqueModificado(e)) return;

            const destino = destinoDoLink(link);

            if (destino) e.preventDefault();

            fechar(destino, link.getAttribute("href"));
        });

        document.addEventListener("keydown", e => {
            if (estado === "fechando") {
                if (e.key === "Tab") e.preventDefault();
                return;
            }

            if (estado !== "aberto") return;

            if (e.key === "Escape") {
                e.preventDefault();
                fechar();
                return;
            }

            if (e.key !== "Tab") return;

            const focaveis = [botao, ...links];
            const atual = focaveis.indexOf(document.activeElement);

            if (
                atual < 0 ||
                (e.shiftKey && atual === 0) ||
                (!e.shiftKey && atual === focaveis.length - 1)
            ) {
                e.preventDefault();

                focaveis[
                    e.shiftKey ? focaveis.length - 1 : 0
                ].focus();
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


    // Diferenciais: clones nas extremidades e rotação automática de 5 segundos.
    function iniciarDiferenciais() {
        const container = $("#heroFeatures");
        const track = $("#heroFeaturesTrack");

        if (!container || !track) return;

        const itens = $$(".feature-item", track);
        const indicadores = $$(".feature-indicator", container);
        const pausa = $(".feature-pause", container);
        const total = itens.length;

        if (total < 2) return;

        let indice = 0;
        let posicao = 1;
        let timer;
        let timerTransicao;

        let animando = false;
        let configurado = false;
        let visivel = true;
        let mouseDentro = false;
        let focoDentro = false;
        let tocando = false;
        let pausado = false;
        let inicioToque;

        function atualizarIndicadores() {
            indicadores.forEach((el, i) => {
                atualizarIndicador(el, i === indice);
            });

            itens.forEach((el, i) => {
                el.classList.toggle("is-active", i === indice);
            });
        }

        function cancelarTimer() {
            clearTimeout(timer);
            timer = null;
        }

        function agendar() {
            cancelarTimer();

            if (
                !menuMobile.matches ||
                !configurado ||
                reduzirMovimento.matches ||
                document.hidden ||
                body.classList.contains("menu-aberto") ||
                mouseDentro ||
                focoDentro ||
                tocando ||
                animando ||
                pausado ||
                !visivel
            ) return;

            timer = setTimeout(() => mover(1), 1500);
        }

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

        function concluirTransicao() {
            clearTimeout(timerTransicao);

            if (!animando) return;

            animando = false;

            if (posicao === 0 || posicao === total + 1) {
                posicao = indice + 1;
                aplicarPosicao(true);
            }

            atualizarIndicadores();
            agendar();
        }

        function transitar() {
            cancelarTimer();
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
                750
            );
        }

        function mover(direcao) {
            if (!configurado || animando) return;

            indice = normalizar(indice + direcao, total);
            posicao += direcao;

            transitar();
        }

        function selecionar(novoIndice) {
            if (!configurado || animando) return;

            novoIndice = normalizar(novoIndice, total);

            if (novoIndice === indice) {
                agendar();
                return;
            }

            indice = novoIndice;
            posicao = indice + 1;

            transitar();
        }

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

        function configurar() {
            cancelarTimer();
            clearTimeout(timerTransicao);

            animando = false;
            inicioToque = null;
            tocando = false;

            $$(".feature-clone", track).forEach(el => {
                el.remove();
            });

            configurado = menuMobile.matches;

            if (pausa) {
                pausa.hidden =
                    !configurado || reduzirMovimento.matches;
            }

            if (!configurado) {
                track.style.removeProperty("transform");
                track.style.removeProperty("transition");

                itens.forEach(el => {
                    el.classList.remove("is-active");
                });

                return;
            }

            track.prepend(criarClone(itens[total - 1]));
            track.append(criarClone(itens[0]));

            posicao = indice + 1;

            aplicarPosicao(true);
            atualizarIndicadores();
            agendar();
        }

        track.addEventListener("transitionend", e => {
            if (
                e.target === track &&
                e.propertyName === "transform"
            ) {
                concluirTransicao();
            }
        });

        indicadores.forEach((el, i) => {
            el.addEventListener("click", () => selecionar(i));
        });

        pausa?.addEventListener("click", () => {
            pausado = !pausado;

            pausa.setAttribute(
                "aria-pressed",
                String(pausado)
            );

            pausa.setAttribute(
                "aria-label",
                pausado
                    ? "Retomar rotação automática"
                    : "Pausar rotação automática"
            );

            pausa.textContent = pausado ? "▶" : "Ⅱ";

            agendar();
        });

        container.addEventListener("mouseenter", () => {
            if (hover.matches) {
                mouseDentro = true;
                cancelarTimer();
            }
        });

        container.addEventListener("mouseleave", () => {
            mouseDentro = false;
            agendar();
        });

        container.addEventListener("focusin", () => {
            focoDentro = true;
            cancelarTimer();
        });

        container.addEventListener("focusout", e => {
            if (!container.contains(e.relatedTarget)) {
                focoDentro = false;
                agendar();
            }
        });

        container.addEventListener("touchstart", e => {
            if (!menuMobile.matches || !e.changedTouches.length) return;

            const t = e.changedTouches[0];

            inicioToque = {
                x: t.clientX,
                y: t.clientY
            };

            tocando = true;

            cancelarTimer();

        }, passivo);

        container.addEventListener("touchend", e => {
            if (!inicioToque || !e.changedTouches.length) return;

            const t = e.changedTouches[0];
            const x = t.clientX - inicioToque.x;
            const y = t.clientY - inicioToque.y;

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

        }, passivo);

        container.addEventListener("touchcancel", () => {
            inicioToque = null;
            tocando = false;

            agendar();

        }, passivo);

        container.addEventListener("keydown", e => {
            if (
                !menuMobile.matches ||
                !["ArrowRight", "ArrowLeft"].includes(e.key)
            ) return;

            e.preventDefault();

            mover(e.key === "ArrowRight" ? 1 : -1);
        });

        if ("IntersectionObserver" in window) {
            new IntersectionObserver(([entrada]) => {
                visivel = entrada.isIntersecting;
                agendar();
            }, {
                threshold: .1
            }).observe(container);
        }

        document.addEventListener("visibilitychange", agendar);
        document.addEventListener("menu:alterado", agendar);

        menuMobile.addEventListener("change", configurar);
        reduzirMovimento.addEventListener("change", configurar);

        configurar();
    }


    // Depoimentos: preserva o posicionamento, a seleção e os gestos originais.
    function iniciarDepoimentos() {
        const grid = $("#feedbacksGrid");

        if (!grid) return;

        const cards = $$(".feedback-card", grid);
        const total = cards.length;

        const anterior = $("#feedbackAnterior");
        const proximo = $("#feedbackProximo");
        const dots = $("#carouselDots");
        const contador = $("#feedbackCounter");

        if (!total) return;

        let indice = 0;
        let inicio = null;
        let bloquearClique = 0;

        const indicadores = [];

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

                const profundidade = telaMobile ? 90 : 115;
                const rotacao = telaMobile ? 23 : 27;

                const escala = distancia === 0
                    ? 1
                    : distancia === 1
                        ? .93
                        : .84;

                const opacidade = distancia === 0
                    ? 1
                    : distancia === 1
                        ? .78
                        : .20;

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

                card.classList.toggle("is-active", distancia === 0);
                card.classList.toggle("is-distant", distancia > 1);

                card.setAttribute(
                    "aria-hidden",
                    distancia === 0 ? "false" : "true"
                );
            });

            indicadores.forEach((el, i) => {
                atualizarIndicador(
                    el,
                    i === indice,
                    "active"
                );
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

        anterior?.addEventListener("click", () => {
            selecionar(indice - 1);
        });

        proximo?.addEventListener("click", () => {
            selecionar(indice + 1);
        });

        cards.forEach((card, i) => {
            card.addEventListener("click", () => {
                if (
                    performance.now() >= bloquearClique &&
                    i !== indice
                ) {
                    selecionar(i);
                }
            });
        });

        grid.addEventListener("pointerdown", e => {
            if (
                !e.isPrimary ||
                (e.pointerType === "mouse" && e.button !== 0)
            ) return;

            inicio = {
                x: e.clientX,
                y: e.clientY,
                id: e.pointerId
            };
        });

        grid.addEventListener("pointermove", e => {
            if (!inicio || e.pointerId !== inicio.id) return;

            const x = e.clientX - inicio.x;
            const y = e.clientY - inicio.y;

            if (
                Math.abs(x) < 55 ||
                Math.abs(x) < Math.abs(y) * 1.3
            ) return;

            inicio = null;
            bloquearClique = performance.now() + 450;

            selecionar(indice + (x < 0 ? 1 : -1));
        });

        function finalizarGesto(e) {
            if (inicio?.id === e.pointerId) {
                inicio = null;
            }
        }

        window.addEventListener("pointerup", finalizarGesto);
        window.addEventListener("pointercancel", finalizarGesto);

        grid.addEventListener("keydown", e => {
            const destinos = {
                ArrowRight: indice + 1,
                ArrowLeft: indice - 1,
                Home: 0,
                End: total - 1
            };

            if (!Object.hasOwn(destinos, e.key)) return;

            e.preventDefault();

            selecionar(destinos[e.key]);
        });

        mobile.addEventListener("change", atualizar);

        grid.setAttribute("role", "region");
        grid.setAttribute("aria-roledescription", "carrossel");

        atualizar();

        grid.classList.add("coverflow-ready");
    }


    // Revelações únicas: conteúdo textual continua disponível a leitores de tela.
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
            entradas.forEach(e => {
                if (e.isIntersecting) {
                    revelar(e.target);
                    observador.unobserve(e.target);
                }
            });
        }, {
            threshold: .01,
            rootMargin: "0px 0px -35px 0px"
        });

        elementos.forEach(el => {
            const possuiPai = elementos.some(outro =>
                outro !== el && outro.contains(el)
            );

            if (
                possuiPai ||
                el.getBoundingClientRect().top < innerHeight - 35
            ) {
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
            if (reduzirMovimento.matches) {
                elementos.forEach(revelar);
                observador.disconnect();
            }
        });
    }


    // Áreas de atuação: marcadores sem transformação evitam piscadas.
    function iniciarEspecialidades() {
        const wrapper = $(".wrapper-faixas");
        const cards = $$(".faixa-bloco");

        if (!wrapper || !cards.length) return;

        cards.forEach((card, i) => {
            card.classList.toggle("entra-direita", i % 2 === 0);
            card.classList.toggle("entra-esquerda", i % 2 !== 0);
        });

        const revelarTodos = () => {
            cards.forEach(card => card.classList.add("ativo"));
        };

        if (
            !("IntersectionObserver" in window) ||
            reduzirMovimento.matches
        ) {
            revelarTodos();
            return;
        }

        const marcadores = new Map();

        let frame = false;
        let observadorTamanho;

        function remover(marcador) {
            observador.unobserve(marcador);
            marcadores.delete(marcador);
            marcador.remove();

            if (!marcadores.size) {
                observadorTamanho?.disconnect();

                window.removeEventListener(
                    "resize",
                    solicitarAtualizacao
                );

                window.removeEventListener(
                    "load",
                    solicitarAtualizacao
                );
            }
        }

        const observador = new IntersectionObserver(entradas => {
            entradas.forEach(e => {
                if (
                    e.isIntersecting &&
                    marcadores.has(e.target)
                ) {
                    marcadores.get(e.target).classList.add("ativo");

                    remover(e.target);
                }
            });
        }, {
            threshold: 0,
            rootMargin: "0px 0px -45px 0px"
        });

        function atualizarMarcadores() {
            frame = false;

            const medidas = Array.from(
                marcadores,
                ([marcador, card]) => [
                    marcador,
                    card.offsetTop +
                        Math.min(card.offsetHeight * .12, 70)
                ]
            );

            medidas.forEach(([marcador, top]) => {
                marcador.style.top = `${top}px`;
            });
        }

        function solicitarAtualizacao() {
            if (!frame && marcadores.size) {
                frame = true;

                requestAnimationFrame(atualizarMarcadores);
            }
        }

        cards.forEach(card => {
            if (
                card.getBoundingClientRect().top <
                innerHeight - 45
            ) {
                card.classList.add("ativo");
                return;
            }

            const marcador = document.createElement("span");

            marcador.setAttribute("aria-hidden", "true");

            marcador.style.cssText =
                "position:absolute;left:50%;width:1px;height:1px;opacity:0;pointer-events:none";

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

        if (marcadores.size) {
            if ("ResizeObserver" in window) {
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
                passivo
            );

            window.addEventListener(
                "load",
                solicitarAtualizacao
            );
        }

        reduzirMovimento.addEventListener("change", () => {
            if (!reduzirMovimento.matches) return;

            revelarTodos();

            Array.from(marcadores.keys()).forEach(remover);

            observador.disconnect();
        });
    }


    // FAQ nativo: um item aberto, com fallback para navegadores antigos.
    function iniciarFaq() {
        const perguntas = $$(".faq-item");

        perguntas.forEach(pergunta => {
            pergunta.addEventListener("toggle", () => {
                if (pergunta.open) {
                    perguntas.forEach(outra => {
                        if (outra !== pergunta && outra.open) {
                            outra.open = false;
                        }
                    });
                }
            });
        });
    }


    // Unidades de atendimento: abas, pontos, setas e gesto só nas fotografias.
    function iniciarSeletorUnidades() {
        const secao = $("#localizacao");

        if (!secao) return;

        const viewport = $(".unidades-viewport", secao);
        const paineis = $$(".unidade-painel", secao);
        const tabs = $$(".unidade-tab", secao);

        const controles = [
            ...tabs,
            ...$$(".unidade-indicador", secao)
        ];

        const contador = $("#unidadeAtual", secao);
        const total = paineis.length;

        if (
            !viewport ||
            total < 2 ||
            viewport.dataset.inicializado === "true"
        ) return;

        viewport.dataset.inicializado = "true";

        let indice = 0;
        let toque;

        function atualizarControles() {
            controles.forEach(el => {
                const ativo = Number(el.dataset.unidade) === indice;

                el.classList.toggle("is-active", ativo);
                el.setAttribute("aria-pressed", String(ativo));
            });

            if (contador) {
                contador.textContent = formatar(indice + 1);
            }
        }

        function selecionar(novoIndice, direcao) {
            if (!Number.isInteger(novoIndice)) return;

            novoIndice = normalizar(novoIndice, total);

            if (novoIndice === indice) return;

            const sentido = direcao || (
                novoIndice > indice ? 1 : -1
            );

            if (paineis[indice].contains(document.activeElement)) {
                tabs[novoIndice]?.focus({ preventScroll: true });
            }

            indice = novoIndice;

            paineis.forEach((painel, i) => {
                painel.classList.remove(
                    "is-active",
                    "entrada-direita",
                    "entrada-esquerda"
                );

                painel.hidden = i !== indice;
                painel.inert = painel.hidden;

                if (i === indice) {
                    painel.classList.add(
                        "is-active",
                        sentido > 0
                            ? "entrada-direita"
                            : "entrada-esquerda"
                    );
                }
            });

            atualizarControles();
        }

        controles.forEach(el => {
            el.addEventListener("click", () => {
                selecionar(Number(el.dataset.unidade));
            });
        });

        $(".unidade-anterior", secao)?.addEventListener("click", () => {
            selecionar(indice - 1, -1);
        });

        $(".unidade-proxima", secao)?.addEventListener("click", () => {
            selecionar(indice + 1, 1);
        });

        $(".unidades-seletor", secao)?.addEventListener("keydown", e => {
            if (
                !["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)
            ) return;

            e.preventDefault();

            if (e.key === "Home" || e.key === "End") {
                selecionar(e.key === "Home" ? 0 : total - 1);

            } else {
                const direcao = e.key === "ArrowRight" ? 1 : -1;

                selecionar(indice + direcao, direcao);
            }

            tabs[indice]?.focus();
        });

        viewport.addEventListener("touchstart", e => {
            toque = null;

            if (
                e.touches.length !== 1 ||
                !e.target.closest(".localizacao-galeria")
            ) return;

            toque = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };

        }, passivo);

        viewport.addEventListener("touchend", e => {
            if (!toque) return;

            const inicio = toque;

            toque = null;

            if (!e.changedTouches.length) return;

            const x = e.changedTouches[0].clientX - inicio.x;
            const y = e.changedTouches[0].clientY - inicio.y;

            if (
                Math.abs(x) < 55 ||
                Math.abs(x) < Math.abs(y) * 1.4
            ) return;

            const direcao = x < 0 ? 1 : -1;

            selecionar(indice + direcao, direcao);

        }, passivo);

        viewport.addEventListener("touchcancel", () => {
            toque = null;
        }, passivo);

        paineis.forEach((painel, i) => {
            painel.hidden = i !== indice;
            painel.inert = painel.hidden;

            painel.classList.toggle("is-active", i === indice);
        });

        atualizarControles();
    }


    // Links internos e link de salto: mantém histórico e foco no destino.
    function iniciarLinks() {
        document.addEventListener("click", e => {
            const link = e.target.closest('a[href^="#"]');

            if (
                !link ||
                link.closest(".menu-mobile") ||
                cliqueModificado(e)
            ) return;

            const destino = destinoDoLink(link);

            if (!destino) return;

            e.preventDefault();

            navegar(destino, link.getAttribute("href"));
        });
    }


    // Inicialização isolada: um módulo não impede os demais de funcionar.
    const modulos = [
        iniciarCabecalho,
        iniciarMenu,
        iniciarDiferenciais,
        iniciarDepoimentos,
        iniciarRevelacoes,
        iniciarEspecialidades,
        iniciarFaq,
        iniciarSeletorUnidades,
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

    html.classList.toggle("js", sucesso);
});