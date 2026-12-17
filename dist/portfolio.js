const siteConfig = {
  whatsappNumber: "50379051536",
  whatsappMessage: "Hola Ferax Studio, quiero cotizar una sesión fotográfica.",
  quoteFormUrl: "cotizador.html",
  email: "luisalfaro0110@gmail.com",
  socials: [
    { label: "Instagram", icon: "instagram", url: "https://www.instagram.com/ferax_sv/", external: true },
    { label: "Facebook", icon: "facebook", url: "https://www.facebook.com/profile.php?id=61587152510380", external: true },
    { label: "TikTok", icon: "tiktok", url: "https://www.tiktok.com/@ferax_sv", external: true },
    {
      label: "Correo",
      icon: "mail",
      url: "https://mail.google.com/mail/?view=cm&fs=1&to=luisalfaro0110@gmail.com&su=Cotizaci%C3%B3n%20fotogr%C3%A1fica",
      external: true,
    },
  ],
};

const grid = document.querySelector("#portfolioGrid");
const filters = document.querySelector("#categoryFilters");
const imageSizeControl = document.querySelector("#imageSizeControl");
const loadMoreButton = document.querySelector("#loadMoreButton");
const galleryCount = document.querySelector("#galleryCount");
const aboutGallery = document.querySelector("#aboutGallery");
const categoryList = document.querySelector("#categoryList");
const menuButton = document.querySelector("#menuButton");
const mainMenu = document.querySelector("#mainMenu");
const socialLinks = document.querySelector("#socialLinks");
const socialFooterLinks = document.querySelector("#socialFooterLinks");
const aboutSocialLinks = document.querySelector("#aboutSocialLinks");
const whatsappLink = document.querySelector("#whatsappLink");
const quoteFormLink = document.querySelector("#quoteFormLink");
const quoteTopLink = document.querySelector("#quoteTopLink");
const quoteStripLink = document.querySelector("#quoteStripLink");
const homeWhatsappLink = document.querySelector("#homeWhatsappLink");
const heroQuoteLink = document.querySelector("#heroQuoteLink");
const portfolioIntro = document.querySelector("#portfolioIntro");
const styleGuide = document.querySelector("#styleGuide");
const loadMoreWrap = document.querySelector(".load-more-wrap");
const serviceSliders = document.querySelectorAll(".service-image[data-gallery]");

const PAGE_SIZE = 12;
const IMAGE_SIZE_KEY = "portfolioImageSize";
const params = new URLSearchParams(window.location.search);
// Videos (dist/videos.js): van en sus propias pestañas, después de las de fotos.
const videoFolders = typeof categoryVideos !== "undefined" ? categoryVideos : {};
const VIDEO_CATEGORIES = Object.keys(videoFolders);
const categories = ["Todo", ...Object.keys(categoryFolders), ...VIDEO_CATEGORIES];
let activeCategory = params.get("category") || "Todo";
if (!categories.includes(activeCategory)) activeCategory = "Todo";
let visibleCount = PAGE_SIZE;
let isLoadingMore = false;
let portfolioTransitionId = 0;
const mixedItemsByCategory = new Map();
const preloadedImages = new Set();
let masonryState = null;
let masonryResizeTimer;

const categoryLabels = {
  Todo: "Todo",
  Gastronomica: "Gastronomía",
  Bebidas: "Bebidas",
  Producto: "Producto",
  Ecommerce: "E-commerce",
  Lifestyle: "Lifestyle",
  Still: "Still",
  Retrato: "Retratos y eventos",
  MiradaPersonal: "Mirada personal",
  Inmobiliaria: "Inmobiliaria",
  StopMotion: "Stop motion",
  Video: "Video",
};

const categoryDescriptions = {
  Gastronomica: "Fotografía de alimentos, bebidas y experiencia de consumo.",
  Bebidas: "Fotografía de cócteles, bebidas y producto gastronómico.",
  Producto: "Imágenes para catálogo, campañas, redes sociales y marca.",
  Ecommerce: "El producto solo, sobre fondo blanco: para tiendas en línea, apps y catálogos.",
  Lifestyle: "El producto en la vida real, con personas o en su espacio: para redes y campañas.",
  Still: "Escenas armadas con props, color y luz alrededor del producto: para campañas y portadas.",
  Retrato: "Retratos, parejas y bodas con dirección, emoción y presencia.",
  MiradaPersonal: "Fotos hechas por curiosidad, fuera del trabajo y a mi manera.",
  Inmobiliaria: "Espacios, interiores y arquitectura listos para vender o reservar.",
};

const categoryDetails = {
  Todo: {
    label: "Portafolio",
    title: "Aquí puedes ver un poco de mi trabajo de fotografía.",
    text: "Una selección para escanear rápido nuestra forma de trabajar: color, composición, detalle y dirección visual para marcas, comida, producto, retrato, interiores y una mirada más personal.",
    image: "dist/assets/portfolio/sobre-mi/fernando-alfaro/dsc07383.jpg",
    meta: "Fotografía comercial / El Salvador",
  },
  Gastronomica: {
    label: "Gastronomía",
    title: "Imágenes que hacen que el producto se antoje.",
    text: "Fotografía para comida y bebida: textura, frescura, manos, detalle y composición. Ideal para restaurantes, menús, redes sociales, campañas y marcas gastronómicas.",
    image: "dist/assets/portfolio/gastronomia/kreef-variado/dsc00598.jpg",
    meta: "Dominos Pizza / Olor de mar / Kreef",
  },
  Bebidas: {
    label: "Bebidas",
    title: "Bebidas frescas, antojables y con personalidad.",
    text: "Fotografía para cócteles, bebidas preparadas y marcas gastronómicas que necesitan mostrar color, textura, hielo, frescura y detalle.",
    image: "dist/assets/portfolio/bebidas/bebidas/DSC03080.JPG",
    meta: "Bebidas / Cócteles / Producto líquido",
  },
  Producto: {
    label: "Producto",
    title: "Detalle, color y precisión para marcas.",
    text: "Fotos de producto para presentar piezas con limpieza visual: catálogos, campañas, lanzamientos, redes sociales y contenido comercial con una estética cuidada.",
    image: "dist/assets/portfolio/producto/Varias/DSC05100-Mejorado-NR 2.jpg",
    meta: "Producto variado / ONE / Brilla Gifts / Flores",
  },
  Ecommerce: {
    label: "E-commerce",
    title: "El producto solo, sobre fondo blanco.",
    text: "<b>Qué es:</b> fotos limpias del producto sobre blanco puro, sin distracciones y con la misma luz y ángulo para toda la línea. <b>Para qué sirve:</b> tiendas en línea, Shopify o Amazon, apps de delivery, catálogos y fichas de producto, donde el cliente necesita ver exactamente lo que compra.",
    image: "dist/assets/portfolio/ecommerce/viva-fresh/viva-fresh-1.jpg",
    meta: "T27 Agendas / Viva Fresh / Brilla Gifts",
  },
  Lifestyle: {
    label: "Lifestyle",
    title: "El producto en la vida real.",
    text: "<b>Qué es:</b> el producto en un entorno de verdad, con personas, manos o un espacio real: una mesa servida, una barra, alguien usándolo o regalándolo. <b>Para qué sirve:</b> redes sociales, menús, campañas y publicidad. Ayuda a que la gente se imagine usándolo y conecta con la emoción de la marca.",
    image: "dist/assets/portfolio/lifestyle/variado/brilla-navidad-3401.jpg",
    meta: "Kreef / La Pampa / La Rueda / Brilla Gifts",
  },
  Still: {
    label: "Still",
    title: "Una escena armada alrededor del producto.",
    text: "<b>Qué es:</b> también se le llama still life o bodegón. Armamos una composición a propósito, sin personas: fondos de color, superficies, props y luz pensados para el producto. <b>Para qué sirve:</b> campañas de temporada, portadas, banners y publicaciones donde la marca quiere verse cuidada y con estilo propio.",
    image: "dist/assets/portfolio/still/brilla-navidad/brilla-navidad-3388.jpg",
    meta: "Brilla Gifts / Navidad / Día de las madres",
  },
  Retrato: {
    label: "Retratos y eventos",
    title: "Retratos y momentos que transmiten presencia.",
    text: "Dirección sencilla, luz limpia y composición cuidada para retratos profesionales, parejas, bodas y eventos. La idea es que la persona se vea natural, clara y segura, y que cada momento importante quede contado.",
    image: "dist/assets/portfolio/retrato/retratos/retratos-996.jpg",
    meta: "Retrato profesional / Parejas / Bodas",
  },
  MiradaPersonal: {
    label: "Mirada personal",
    title: "Una forma distinta de mirar el mundo.",
    text: "Aparte del trabajo, también me gusta tomar fotos por gusto. Es una forma de ver el mundo diferente, a mi manera: sin encargo, sin brief, solo siguiendo la luz, los detalles y lo que me llama la atención.",
    image: "dist/assets/portfolio/Mirada persona/DSC00902.JPG",
    meta: "Fotos por hobby / Mirada propia",
  },
  Inmobiliaria: {
    label: "Inmobiliaria",
    title: "Espacios claros para vender, rentar o reservar.",
    text: "Fotografía para apartamentos, Airbnb, arquitectura e interiores. Mostramos la amplitud, distribución, luz y detalles que hacen que un lugar se entienda mejor.",
    image: "dist/assets/portfolio/inmobiliaria/urbanica/dsc01890-mejorado-nr.jpg",
    meta: "Urbanica / Airbnb / Interiores",
  },
  StopMotion: {
    label: "Stop motion",
    title: "Productos que se mueven solos.",
    text: "El stop motion es una animación cuadro por cuadro: tomamos decenas de fotos moviendo el producto un poquito entre cada una y, al unirlas, parece que se arma, se sirve o se mueve solo. Funciona muy bien para lanzamientos, reels y anuncios cortos que detienen el scroll.",
    image: "dist/assets/video/stop-motion/crepa.jpg",
    meta: "Animación cuadro por cuadro / Reels",
  },
  Video: {
    label: "Video",
    title: "Video para contar tu marca.",
    text: "Video profesional con cámara: piezas corporativas, entrevistas, reels y contenido para redes. Se puede grabar en la misma sesión que las fotos.",
    image: "dist/assets/video/corporativo/xplori.jpg",
    meta: "Xplori / Video corporativo",
  },
};

// Guía para no confundir los tres estilos de fotografía de producto.
const STYLE_GUIDE = [
  {
    category: "Ecommerce",
    name: "E-commerce",
    image: "dist/assets/portfolio/ecommerce/viva-fresh/viva-fresh-1.jpg",
    what: "El producto solo, sobre fondo blanco puro.",
    use: "Tienda en línea, apps de delivery, catálogos y fichas de producto.",
  },
  {
    category: "Lifestyle",
    name: "Lifestyle",
    image: "dist/assets/portfolio/lifestyle/variado/brilla-navidad-3401.jpg",
    what: "El producto en la vida real: con personas, manos o en su espacio.",
    use: "Redes sociales, menús, campañas y publicidad que conecta.",
  },
  {
    category: "Still",
    name: "Still",
    image: "dist/assets/portfolio/still/brilla-navidad/brilla-navidad-3388.jpg",
    what: "Una escena armada sin personas: props, color, superficies y luz.",
    use: "Campañas de temporada, portadas, banners y piezas de marca.",
  },
];
const STYLE_GUIDE_ON = ["Todo", "Producto", "Ecommerce", "Lifestyle", "Still"];

const portfolioIntroHighlights = [
  {
    image: "dist/assets/portfolio/gastronomia/kreef-variado/dsc00598.jpg",
    label: "Gastronomía",
    category: "Gastronomica",
  },
  {
    image: "dist/assets/portfolio/producto/Varias/DSC05100-Mejorado-NR 2.jpg",
    label: "Producto",
    category: "Producto",
  },
  {
    image: "dist/assets/portfolio/bebidas/bebidas/DSC03080.JPG",
    label: "Bebidas",
    category: "Bebidas",
  },
  {
    image: "dist/assets/portfolio/inmobiliaria/urbanica/dsc01890-mejorado-nr.jpg",
    label: "Interiores",
    category: "Inmobiliaria",
  },
];

/* ---- Fotos configurables desde el panel interno (dist/site-media.js) ---- */
const MEDIA = window.FERAX_MEDIA || {};
if (MEDIA.covers) {
  Object.entries(MEDIA.covers).forEach(([cat, img]) => {
    if (img && categoryDetails[cat]) categoryDetails[cat].image = img;
  });
  portfolioIntroHighlights.forEach((item) => {
    if (MEDIA.covers[item.category]) item.image = MEDIA.covers[item.category];
  });
}
if (Array.isArray(MEDIA.aboutSlider) && MEDIA.aboutSlider.length) {
  document.querySelectorAll(".editorial-slider img").forEach((img, i) => {
    if (MEDIA.aboutSlider[i]) img.src = MEDIA.aboutSlider[i];
  });
}

function categoryLabel(category) {
  return categoryLabels[category] || category;
}

// Fotos en Cloudinary: se pide el ancho justo (f_auto y q_auto eligen formato y calidad).
function cloudWidth(filePath, width) {
  return /^https:\/\/res\.cloudinary\.com\//.test(filePath)
    ? filePath.replace(/\/image\/upload\/(?:[a-z]_[^/]*\/)?/, `/image/upload/f_auto,q_auto,c_limit,w_${width}/`)
    : filePath;
}

function optimizedPath(filePath) {
  if (filePath.includes("dist/assets/images/")) {
    return filePath
      .replace("dist/assets/images/", "dist/assets/optimized/images/")
      .replace(/\.[^.]+$/, ".jpg");
  }

  return filePath;
}

function socialAnchor(social) {
  const target = social.external ? ' target="_blank" rel="noreferrer"' : "";
  return `
    <a href="${social.url}"${target} aria-label="${social.label} de Ferax Studio">
      <span class="social-icon" aria-hidden="true">${socialIcon(social.icon)}</span>
      <span>${social.label}</span>
    </a>
  `;
}

function socialIcon(name) {
  const icons = {
    instagram: '<svg viewBox="0 0 24 24" focusable="false"><rect x="4" y="4" width="16" height="16" rx="5"></rect><circle cx="12" cy="12" r="3.5"></circle><circle cx="16.8" cy="7.2" r="0.9"></circle></svg>',
    facebook: '<svg viewBox="0 0 24 24" focusable="false"><path d="M14.2 8.2h2.1V4.8c-.4-.1-1.6-.2-3-.2-3 0-5 1.8-5 5.1v2.8H5v3.8h3.3V24h4v-7.7h3.2l.5-3.8h-3.7V10c0-1.1.3-1.8 1.9-1.8z"></path></svg>',
    tiktok: '<svg viewBox="0 0 24 24" focusable="false"><path d="M15.5 3c.4 3 2.1 4.8 5 5.1v3.4c-1.9.1-3.6-.5-5-1.6v6.3c0 3.2-2.4 5.8-5.8 5.8C6.6 22 4 19.6 4 16.5c0-3.4 2.8-5.9 6.5-5.6v3.5c-1.6-.2-2.8.7-2.8 2.1 0 1.2.9 2.1 2.1 2.1 1.4 0 2.2-.8 2.2-2.7V3h3.5z"></path></svg>',
    mail: '<svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m4 7 8 6 8-6"></path></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" focusable="false"><path d="M4.5 19.5 5.8 16A7.8 7.8 0 1 1 9 19.1l-4.5.4z"></path><path d="M9.4 8.2c-.2-.5-.4-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.2 5 4.3 2.5.9 3 .7 3.6.6.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.1-.2-.2-.5-.4l-1.8-.9c-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6l-.8-1.8z"></path></svg>',
  };
  return icons[name] || icons.instagram;
}

function renderStyleGuide() {
  if (!styleGuide) return;
  styleGuide.hidden = true;
  styleGuide.innerHTML = "";
}

function renderPortfolioIntro() {
  renderStyleGuide();
  if (!portfolioIntro) return;

  const details = categoryDetails[activeCategory] || categoryDetails.Todo;
  portfolioIntro.className = activeCategory === "Todo" ? "portfolio-intro portfolio-intro-featured" : "portfolio-intro";

  if (activeCategory === "Todo") {
    portfolioIntro.innerHTML = `
      <div class="portfolio-intro-copy">
        <p class="small-label">${details.label}</p>
        <h1>${details.title}</h1>
        <p>${details.text}</p>
        <div class="portfolio-intro-actions">
          <a class="outline-button" href="#portfolioGrid">Ver galería</a>
          <a class="text-link" href="contacto.html">Cotizar proyecto</a>
        </div>
        <span>${details.meta}</span>
      </div>
      <div class="portfolio-intro-collage" aria-label="Muestra de fotografía de Ferax Studio">
        ${portfolioIntroHighlights
          .map(
            (item, index) => `
              <a href="portfolio.html?category=${encodeURIComponent(item.category)}" data-intro-category="${item.category}" class="portfolio-intro-tile tile-${index + 1}">
                <img src="${optimizedPath(item.image)}" alt="${item.label} de Ferax Studio" loading="${index === 0 ? "eager" : "lazy"}" decoding="async" />
                <span>${item.label}</span>
              </a>
            `
          )
          .join("")}
      </div>
    `;

    return;
  }

  portfolioIntro.innerHTML = `
    <figure class="portfolio-intro-image">
      <img src="${introImageSrc(activeCategory)}" alt="${details.label} de Ferax Studio" decoding="async" fetchpriority="high" />
    </figure>
    <div class="portfolio-intro-copy">
      <p class="small-label">${details.label}</p>
      <h1>${details.title}</h1>
      <p>${details.text}</p>
      <span>${details.meta}</span>
    </div>
  `;
}

function getAllItems() {
  const items = Object.entries(categoryFolders).flatMap(([category, images]) =>
    images.map((image) => ({
      category,
      image,
      place: categoryLabel(category),
      title: categoryLabel(category),
    }))
  );
  const photos = items.map((item, index) => ({ ...item, sortKey: (index * 37) % (items.length + 1) }));
  const videos = Object.entries(videoFolders).flatMap(([category, list]) =>
    list.map((v, index) => ({ category, image: v.poster, video: v.video, title: v.title || categoryLabel(category), sortKey: index }))
  );
  return [...photos, ...videos];
}

function shuffleItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function getProjectKey(item) {
  const parts = item.image.split("/");
  return parts.length > 2 ? parts[parts.length - 2] : item.category;
}

function mixItemsByProject(items) {
  const groups = items.reduce((projectGroups, item) => {
    const projectKey = getProjectKey(item);
    if (!projectGroups.has(projectKey)) projectGroups.set(projectKey, []);
    projectGroups.get(projectKey).push(item);
    return projectGroups;
  }, new Map());

  const shuffledGroups = shuffleItems([...groups.values()]).map((group) => shuffleItems(group));
  const mixed = [];
  let hasItems = true;

  while (hasItems) {
    hasItems = false;
    shuffleItems(shuffledGroups).forEach((group) => {
      const nextItem = group.shift();
      if (nextItem) {
        mixed.push(nextItem);
        hasItems = true;
      }
    });
  }

  return mixed;
}

function getFilteredItems() {
  // "Todo" muestra solo fotos; los videos tienen sus pestañas.
  const filtered = getAllItems().filter((item) => {
    return activeCategory === "Todo" ? !item.video : item.category === activeCategory;
  });
  if (VIDEO_CATEGORIES.includes(activeCategory)) return filtered;
  if (activeCategory === "Todo") {
    return filtered.sort((a, b) => a.sortKey - b.sortKey);
  }
  // Si en el panel se eligió un orden para esta categoría, se respeta tal cual.
  const ordered = (window.FERAX_MEDIA && window.FERAX_MEDIA.ordered) || {};
  if (ordered[activeCategory]) return filtered;
  if (!mixedItemsByCategory.has(activeCategory)) {
    mixedItemsByCategory.set(activeCategory, mixItemsByProject(filtered));
  }
  return mixedItemsByCategory.get(activeCategory);
}

function updateUrl() {
  const next = new URLSearchParams();
  if (activeCategory !== "Todo") next.set("category", activeCategory);
  const query = next.toString();
  window.history.replaceState({}, "", query ? `portfolio.html?${query}` : "portfolio.html");
}

function syncFilterState({ scrollActive = false } = {}) {
  filters?.querySelectorAll(".filter-button").forEach((item) => {
    const isActive = item.dataset.category === activeCategory;
    item.classList.toggle("active", isActive);
    item.setAttribute("aria-pressed", isActive.toString());
    if (isActive && scrollActive) item.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  });
}

function scrollToGallery() {
  const portfolioSection = document.querySelector(".portfolio-section");
  if (!portfolioSection) return;

  const headerOffset = document.querySelector(".site-header")?.offsetHeight || 0;
  const targetTop = portfolioSection.getBoundingClientRect().top + window.scrollY - headerOffset - 14;
  window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
}

function refreshPortfolioView({ shouldScroll = false, updateIntro = false, preserveViewport = false, animated = true, smooth = false } = {}) {
  const anchor = preserveViewport ? document.querySelector(".portfolio-section") : null;
  const anchorTop = anchor?.getBoundingClientRect().top;
  const transitionId = ++portfolioTransitionId;
  const introStartHeight = portfolioIntro?.offsetHeight;
  const canAnimateIntro = animated && !window.matchMedia("(max-width: 700px)").matches;

  syncFilterState({ scrollActive: shouldScroll });

  const applyUpdate = () => {
    if (transitionId !== portfolioTransitionId) return;

    if (portfolioIntro && canAnimateIntro && introStartHeight) {
      portfolioIntro.style.height = `${introStartHeight}px`;
    }

    if (updateIntro) renderPortfolioIntro();
    renderPortfolio({ animateItems: true });

    if (portfolioIntro && canAnimateIntro && introStartHeight) {
      const introEndHeight = portfolioIntro.scrollHeight;
      portfolioIntro.style.height = `${introStartHeight}px`;
      portfolioIntro.offsetHeight;
      portfolioIntro.style.height = `${introEndHeight}px`;
      window.setTimeout(() => {
        if (transitionId === portfolioTransitionId) portfolioIntro.style.height = "";
      }, 560);
    }

    if (anchor && typeof anchorTop === "number" && !shouldScroll) {
      const nextTop = anchor.getBoundingClientRect().top;
      window.scrollTo({ top: window.scrollY + nextTop - anchorTop, behavior: "instant" });
    }

    if (shouldScroll) window.setTimeout(scrollToGallery, 80);
  };

  if (animated) {
    window.setTimeout(applyUpdate, 80);
    return;
  }

  // Cambio de categoría: todo se desvanece, se reemplaza y vuelve a aparecer. Las alturas cambian con animación
  // (la de arriba y la de la galería), así la página nunca da un salto.
  if (smooth && grid && !reduceMotionPref()) {
    smoothSwap({ transitionId, updateIntro });
    return;
  }

  applyUpdate();
}

function smoothSwap({ transitionId, updateIntro }) {
  const alive = () => transitionId === portfolioTransitionId;
  const header = document.querySelector(".site-header");
  const headerH = header && !header.classList.contains("is-hidden") ? header.offsetHeight : 0;
  const introRect = portfolioIntro?.getBoundingClientRect();
  // Si la parte de arriba ya no se ve, se puede ajustar sin que se note; si se ve, se anima.
  const introVisible = Boolean(updateIntro && introRect && introRect.bottom > headerH + 8);
  const oldIntroH = portfolioIntro?.offsetHeight || 0;
  const filtersTop0 = filters?.getBoundingClientRect().top || 0;
  const lockedH = grid.offsetHeight;

  grid.classList.remove("is-entering");
  grid.style.transition = "";
  grid.style.minHeight = `${lockedH}px`;
  grid.classList.add("is-leaving");
  if (introVisible) portfolioIntro.classList.add("is-leaving");

  warmCategory(activeCategory);
  const fadeOut = new Promise((resolve) => window.setTimeout(resolve, 220));
  const coverReady = updateIntro && activeCategory !== "Todo" ? imageReady(introImageSrc(activeCategory), 420) : Promise.resolve();

  Promise.all([fadeOut, coverReady]).then(() => {
    if (!alive()) return;
    if (updateIntro) renderPortfolioIntro();
    renderPortfolio({ animateItems: true });

    if (portfolioIntro && updateIntro) {
      portfolioIntro.style.height = "";
      const newIntroH = portfolioIntro.offsetHeight;
      if (introVisible && newIntroH !== oldIntroH) {
        portfolioIntro.style.height = `${oldIntroH}px`;
        portfolioIntro.offsetHeight;
        portfolioIntro.style.height = `${newIntroH}px`;
        window.setTimeout(() => { if (alive()) portfolioIntro.style.height = ""; }, 520);
      } else if (!introVisible && filters) {
        // La parte de arriba está fuera de pantalla: se compensa el scroll para que los botones no se muevan.
        window.scrollTo({ top: window.scrollY + filters.getBoundingClientRect().top - filtersTop0, behavior: "instant" });
      }
    }

    window.setTimeout(() => {
      if (!alive()) return;
      grid.classList.remove("is-leaving");
      portfolioIntro?.classList.remove("is-leaving");
      grid.classList.add("is-entering");
    }, 20);

    // La galería pasa de su alto anterior al nuevo con animación (por ejemplo, de 24 fotos a 12).
    window.setTimeout(() => {
      if (!alive()) return;
      grid.classList.remove("is-entering");
      grid.style.minHeight = "";
      const naturalH = grid.offsetHeight;
      if (naturalH >= lockedH - 2) return;
      grid.style.minHeight = `${lockedH}px`;
      grid.offsetHeight;
      grid.style.transition = "min-height 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease, transform 0.28s ease";
      grid.style.minHeight = `${naturalH}px`;
      window.setTimeout(() => {
        if (!alive()) return;
        grid.style.transition = "";
        grid.style.minHeight = "";
      }, 560);
    }, 750);
  });
}

function reduceMotionPref() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function setActiveCategory(category, options = {}) {
  if (!categories.includes(category)) return;
  const isSameCategory = activeCategory === category;
  activeCategory = category;
  visibleCount = PAGE_SIZE;
  updateUrl();

  if (isSameCategory) {
    if (options.updateIntro) renderPortfolioIntro();
    syncFilterState({ scrollActive: options.shouldScroll });
    if (options.shouldScroll) scrollToGallery();
    return;
  }

  refreshPortfolioView(options);
}

function portfolioCardMarkup(item, className = "") {
  if (item.video) {
    // Stop motion: se reproduce solo, en silencio, cuando la tarjeta está a la vista. Video con sonido: portada y botón de play.
    const inline = item.category === "StopMotion";
    return `
    <a class="portfolio-card is-video${className ? ` ${className}` : ""}" href="${item.video}" data-fancybox="portfolio" data-type="html5video" data-caption="${item.title}">
      <img src="${item.image}" alt="${item.title} · ${categoryLabel(item.category)} de Ferax Studio" loading="lazy" decoding="async" />
      ${inline ? `<video muted loop playsinline preload="none" poster="${item.image}" data-src="${item.video}" aria-hidden="true"></video>` : ""}
      <span class="video-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>
      <span class="video-title">${item.title}</span>
    </a>
  `;
  }
  return `
    <a class="portfolio-card${className ? ` ${className}` : ""}" href="${optimizedPath(item.image)}" data-fancybox="portfolio" data-caption="${categoryLabel(item.category)}">
      <img src="${cloudWidth(optimizedPath(item.image), 1200)}" alt="${categoryLabel(item.category)} de Ferax Studio" loading="lazy" decoding="async" />
    </a>
  `;
}

function introImageSrc(category) {
  const details = categoryDetails[category];
  return details && details.image ? cloudWidth(optimizedPath(details.image), 1100) : "";
}

// Fotos de una categoría en el mismo orden en que se mostrarán.
function itemsForCategory(category) {
  const current = activeCategory;
  activeCategory = category;
  try { return getFilteredItems(); } finally { activeCategory = current; }
}

// Al pasar el dedo o el ratón por un botón se descargan su portada y sus primeras fotos, así el cambio es inmediato.
const warmedCategories = new Set();
function warmCategory(category) {
  if (!category || warmedCategories.has(category) || !categories.includes(category)) return;
  warmedCategories.add(category);
  if (category !== "Todo") preloadImage(introImageSrc(category));
  itemsForCategory(category).slice(0, 8).forEach((item) => {
    if (!item.video) preloadImage(cloudWidth(optimizedPath(item.image), 1200));
  });
}

// Espera a que una foto esté lista para pintarse, pero nunca más de maxMs.
function imageReady(src, maxMs) {
  if (!src) return Promise.resolve();
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  const ready = image.decode ? image.decode().catch(() => {}) : new Promise((resolve) => { image.onload = image.onerror = resolve; });
  return Promise.race([ready, new Promise((resolve) => window.setTimeout(resolve, maxMs))]);
}

function preloadImage(src) {
  if (!src || preloadedImages.has(src)) return;
  preloadedImages.add(src);

  const image = new Image();
  image.decoding = "async";
  image.src = src;
}

function preloadNextPortfolioPage(items = getFilteredItems()) {
  if (!grid) return;

  const start = visibleCount;
  const end = Math.min(visibleCount + PAGE_SIZE, items.length);
  items.slice(start, end).forEach((item) => preloadImage(cloudWidth(optimizedPath(item.image), 1200)));
}

function updateGalleryMeta(visibleItemsCount, totalItemsCount) {
  if (galleryCount) {
    const noun = VIDEO_CATEGORIES.includes(activeCategory) ? (totalItemsCount === 1 ? "video" : "videos") : "fotos";
    galleryCount.textContent = totalItemsCount === 0 ? "Próximamente" : `Mostrando ${visibleItemsCount} de ${totalItemsCount} ${noun}`;
  }

  const hasMore = visibleItemsCount < totalItemsCount;
  if (loadMoreButton) {
    loadMoreButton.hidden = !hasMore || autoLoad;
  }
  loadMoreWrap?.classList.toggle("has-more", hasMore);
}

function getMasonryGap(batch) {
  const gap = parseFloat(window.getComputedStyle(batch).columnGap);
  return Number.isFinite(gap) ? gap : 18;
}

function getMasonryColumns(batch, gap) {
  const desiredWidth = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--portfolio-image-size")) || 360;
  const containerWidth = batch.clientWidth;
  return Math.max(1, Math.floor((containerWidth + gap) / (desiredWidth + gap)));
}

function getMasonryMetrics(batch) {
  const gap = getMasonryGap(batch);
  const columns = getMasonryColumns(batch, gap);
  const width = (batch.clientWidth - gap * (columns - 1)) / columns;
  return { columns, gap, width };
}

function getCardHeight(card, width) {
  const image = card.querySelector("img");
  if (!image) return width;
  const ratio = image.naturalWidth && image.naturalHeight ? image.naturalHeight / image.naturalWidth : 1;
  return width * ratio;
}

function placeMasonryCards(cards, { reset = false } = {}) {
  const batch = grid?.querySelector(".portfolio-batch");
  if (!batch) return;

  const metrics = getMasonryMetrics(batch);
  const needsReset =
    reset ||
    !masonryState ||
    masonryState.columns !== metrics.columns ||
    Math.abs(masonryState.width - metrics.width) > 0.5;

  if (needsReset) {
    masonryState = {
      columns: metrics.columns,
      gap: metrics.gap,
      width: metrics.width,
      heights: Array(metrics.columns).fill(0),
    };
    batch.querySelectorAll(".portfolio-card").forEach((card) => {
      delete card.dataset.masonryPlaced;
    });
  }

  cards.forEach((card) => {
    if (card.dataset.masonryPlaced === "true") return;
    const image = card.querySelector("img");
    if (image && !image.complete) return;

    const columnIndex = masonryState.heights.indexOf(Math.min(...masonryState.heights));
    const left = columnIndex * (masonryState.width + masonryState.gap);
    const top = masonryState.heights[columnIndex];
    const height = getCardHeight(card, masonryState.width);

    card.style.width = `${masonryState.width}px`;
    card.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    card.dataset.masonryPlaced = "true";
    if (card.classList.contains("is-new")) {
      requestAnimationFrame(() => {
        card.classList.add("is-visible");
        const delay = parseFloat(card.style.getPropertyValue("--enter-delay")) || 0;
        window.setTimeout(() => card.classList.remove("is-new", "is-visible"), delay + 520);
      });
    }
    masonryState.heights[columnIndex] += height + masonryState.gap;
  });

  batch.style.height = `${Math.max(...masonryState.heights, 0)}px`;
}

function layoutMasonry({ reset = false } = {}) {
  const cards = [...(grid?.querySelectorAll(".portfolio-card") || [])];
  placeMasonryCards(cards, { reset });
}

function setupMasonryImageLoad(card) {
  const image = card.querySelector("img");
  if (!image || image.complete) {
    placeMasonryCards([card]);
    return;
  }
  image.addEventListener("load", () => placeMasonryCards([card]), { once: true });
}

function renderPortfolio({ animateItems = false } = {}) {
  if (!grid) return;

  const items = getFilteredItems();
  const visibleItems = items.slice(0, visibleCount);
  masonryState = null;

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="portfolio-empty">
        <p class="small-label">${categoryLabel(activeCategory)}</p>
        <h2>Esta sección está guardando espacio para lo que viene.</h2>
        <p>Pronto van aquí las fotos que hago por curiosidad, sin encargo y sin brief.</p>
      </div>
    `;
    updateGalleryMeta(0, 0);
    return;
  }

  grid.innerHTML = `
    <div class="portfolio-batch">
      ${visibleItems.map((item) => portfolioCardMarkup(item)).join("")}
    </div>
  `;
  updateGalleryMeta(visibleItems.length, items.length);

  if (window.Fancybox) Fancybox.bind("[data-fancybox='portfolio']", {});
  grid.querySelectorAll(".portfolio-card").forEach(setupMasonryImageLoad);
  watchInlineVideos(grid);
  requestAnimationFrame(() => layoutMasonry({ reset: true }));
  window.setTimeout(() => preloadNextPortfolioPage(items), 250);
  window.setTimeout(maybeLoadMore, 900);
}

// Los videos de stop motion cargan y se reproducen solo cuando se ven en pantalla.
const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const videoObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const video = entry.target;
    if (entry.isIntersecting) {
      if (!video.src) video.src = video.dataset.src;
      if (!reduceMotion) video.play().then(() => video.classList.add("is-playing")).catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  });
}, { threshold: 0.35 }) : null;
function watchInlineVideos(root) {
  if (!videoObserver) return;
  root.querySelectorAll("video[data-src]").forEach((video) => videoObserver.observe(video));
}

function setupMasonryResize() {
  if (!grid) return;

  window.addEventListener("resize", () => {
    window.clearTimeout(masonryResizeTimer);
    masonryResizeTimer = window.setTimeout(() => layoutMasonry({ reset: true }), 120);
  });
}

function setupImageSizeControl() {
  const applyResponsiveImageSize = () => {
    const isMobile = window.matchMedia("(max-width: 700px)").matches;
    if (isMobile) {
      const mobileSize = Math.max(132, Math.floor((document.documentElement.clientWidth - 42) / 2));
      document.documentElement.style.setProperty("--portfolio-image-size", `${mobileSize}px`);
      requestAnimationFrame(() => layoutMasonry({ reset: true }));
      return true;
    }

    return false;
  };

  if (applyResponsiveImageSize()) {
    window.addEventListener("resize", applyResponsiveImageSize);
    return;
  }

  if (!imageSizeControl) return;

  const savedSize = window.localStorage?.getItem(IMAGE_SIZE_KEY);
  const initialSize = savedSize || imageSizeControl.value;
  imageSizeControl.value = initialSize;
  document.documentElement.style.setProperty("--portfolio-image-size", `${initialSize}px`);

  imageSizeControl.addEventListener("input", () => {
    document.documentElement.style.setProperty("--portfolio-image-size", `${imageSizeControl.value}px`);
    window.localStorage?.setItem(IMAGE_SIZE_KEY, imageSizeControl.value);
    requestAnimationFrame(() => layoutMasonry({ reset: true }));
  });

  window.addEventListener("resize", () => {
    if (applyResponsiveImageSize()) return;
    const currentSize = window.localStorage?.getItem(IMAGE_SIZE_KEY) || imageSizeControl.value;
    document.documentElement.style.setProperty("--portfolio-image-size", `${currentSize}px`);
    requestAnimationFrame(() => layoutMasonry({ reset: true }));
  });
}

// Un color sobrio por categoría (tonos apagados, sin azul).
const CATEGORY_COLORS = {
  Todo: "#1d1d1f",
  Gastronomica: "#a0583f",
  Bebidas: "#7d5a2f",
  Producto: "#56604f",
  Ecommerce: "#5e5a55",
  Retrato: "#7a4f5f",
  MiradaPersonal: "#6b6a3f",
  Inmobiliaria: "#8a6d52",
  StopMotion: "#9a6a2a",
  Video: "#6a3434",
};
function categoryColor(category) {
  return CATEGORY_COLORS[category] || "#4a4a48";
}

function renderFilters() {
  if (!filters) return;

  filters.innerHTML = categories
    .map((category) => `<button class="filter-button" type="button" data-category="${category}" style="--cat:${categoryColor(category)}" aria-pressed="false">${categoryLabel(category)}</button>`)
    .join("");

  const warmFromEvent = (event) => {
    const button = event.target.closest && event.target.closest("[data-category]");
    if (button) warmCategory(button.dataset.category);
  };
  filters.addEventListener("pointerover", warmFromEvent);
  filters.addEventListener("focusin", warmFromEvent);
  filters.addEventListener("touchstart", warmFromEvent, { passive: true });
  // Con la página quieta, se adelantan las portadas de todas las categorías.
  const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 1500));
  window.addEventListener("load", () => idle(() => categories.forEach((category) => {
    if (category !== "Todo") preloadImage(introImageSrc(category));
  })), { once: true });

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    setActiveCategory(button.dataset.category, { updateIntro: true, preserveViewport: true, animated: false, smooth: true });
  });

  syncFilterState();
}

// Carga automática: al acercarse al final de la galería se agregan más fotos, sin tocar ningún botón.
// El botón "Ver más" queda solo para navegadores sin IntersectionObserver.
const autoLoad = "IntersectionObserver" in window;
let loadObserver = null;
function maybeLoadMore() {
  if (!autoLoad || !loadMoreWrap || isLoadingMore || !loadMoreWrap.classList.contains("has-more")) return;
  const rect = loadMoreWrap.getBoundingClientRect();
  if (rect.top < window.innerHeight + 900) loadNextPage();
}
function setupLoadMore() {
  loadMoreButton?.addEventListener("click", () => {
    loadNextPage();
  });
  if (!autoLoad || !loadMoreWrap) return;
  if (loadMoreButton) loadMoreButton.hidden = true;
  loadObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) maybeLoadMore();
  }, { rootMargin: "0px 0px 900px 0px" });
  loadObserver.observe(loadMoreWrap);
}

function loadNextPage() {
  if (!grid || isLoadingMore) return;

  const items = getFilteredItems();
  if (visibleCount >= items.length) return;

  isLoadingMore = true;
  const previousCount = visibleCount;
  const nextCount = Math.min(visibleCount + PAGE_SIZE, items.length);
  loadMoreButton?.classList.add("is-loading");
  visibleCount = nextCount;

  requestAnimationFrame(() => {
    let batch = grid.querySelector(".portfolio-batch");
    if (!batch) {
      grid.innerHTML = `<div class="portfolio-batch"></div>`;
      batch = grid.querySelector(".portfolio-batch");
    }
    batch?.insertAdjacentHTML("beforeend", items.slice(previousCount, nextCount).map((item) => portfolioCardMarkup(item, "is-new")).join(""));
    const newCards = [...grid.querySelectorAll(".portfolio-card")].slice(previousCount, nextCount);
    newCards.forEach((card, index) => {
      card.style.setProperty("--enter-delay", `${index * 85}ms`);
      const image = card.querySelector("img");
      if (image) image.loading = "eager";
    });
    newCards.forEach(setupMasonryImageLoad);
    placeMasonryCards(newCards);
    watchInlineVideos(batch);
    updateGalleryMeta(nextCount, items.length);
    if (window.Fancybox) Fancybox.bind("[data-fancybox='portfolio']", {});
    loadMoreWrap?.classList.add("is-loading");
    window.setTimeout(() => preloadNextPortfolioPage(items), 250);
    // Se espera a que las fotos nuevas tengan su lugar antes de revisar si hace falta otra tanda
    // (si no, la galería todavía se ve corta y cargaría todo de golpe).
    const started = Date.now();
    const settle = () => {
      const placed = newCards.every((card) => card.dataset.masonryPlaced === "true");
      if (!placed && Date.now() - started < 2500) { window.setTimeout(settle, 120); return; }
      loadMoreButton?.classList.remove("is-loading");
      loadMoreWrap?.classList.remove("is-loading");
      isLoadingMore = false;
      maybeLoadMore();
    };
    window.setTimeout(settle, 120);
  });
}

function setupPortfolioIntroLinks() {
  styleGuide?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-guide-category]");
    if (!card) return;
    setActiveCategory(card.dataset.guideCategory, { shouldScroll: true, updateIntro: true });
  });
  portfolioIntro?.addEventListener("click", (event) => {
    const categoryLink = event.target.closest("[data-intro-category]");
    if (categoryLink) {
      event.preventDefault();
      setActiveCategory(categoryLink.dataset.introCategory, { shouldScroll: true, updateIntro: true });
      return;
    }

    const galleryLink = event.target.closest('a[href="#portfolioGrid"]');
    if (!galleryLink) return;

    event.preventDefault();
    scrollToGallery();
  });
}

function setupCategoryLinks() {
  document.querySelectorAll("[data-filter-link]").forEach((link) => {
    link.addEventListener("click", () => {
      window.location.href = `portfolio.html?category=${encodeURIComponent(link.dataset.filterLink)}`;
    });
  });
}

function renderCategoryList() {
  if (!categoryList) return;

  categoryList.innerHTML = [...Object.keys(categoryFolders), ...VIDEO_CATEGORIES]
    .map((category) => {
      const isVideo = VIDEO_CATEGORIES.includes(category);
      const count = (isVideo ? videoFolders : categoryFolders)[category].length;
      const noun = isVideo ? (count === 1 ? "video" : "videos") : "fotos";
      return `
        <a class="category-card" href="portfolio.html?category=${encodeURIComponent(category)}">
          <i></i>
          <h2>${categoryLabel(category)}</h2>
          <strong>${count === 0 ? "Próximamente" : `${count} ${noun}`}</strong>
          <p>${categoryDescriptions[category]}</p>
        </a>
      `;
    })
    .join("");
}

// Versión liviana de una foto (dist/thumbs.js), si existe: "s" para mostrar, "l" para ampliar.
function thumbOf(image, size) {
  const t = (window.FERAX_THUMBS || {})[image];
  return (t && t[size]) || cloudWidth(optimizedPath(image), size === "s" ? 900 : 2000);
}

function renderAboutGallery() {
  if (!aboutGallery) return;

  aboutGallery.innerHTML = aboutImages
    .map((image, index) => `
      <a href="${thumbOf(image, "l")}" data-fancybox="about" data-caption="Sobre mí ${index + 1}">
        <img src="${thumbOf(image, "s")}" alt="Fernando Alfaro trabajando ${index + 1}" loading="lazy" decoding="async" />
      </a>
    `)
    .join("");

  if (window.Fancybox) {
    Fancybox.bind("[data-fancybox='about']", {});
    Fancybox.bind("[data-fancybox='en-accion']", {});
  }
}

function setupAutoHideHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  let lastY = window.scrollY;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const menuOpen = mainMenu?.classList.contains("open");
    const lightboxOpen = document.documentElement.classList.contains("qlb-open") || document.body.classList.contains("fancybox-active");
    if (menuOpen || y < header.offsetHeight + 20) header.classList.remove("is-hidden");
    else if (!lightboxOpen && y > lastY + 6) header.classList.add("is-hidden");
    else if (y < lastY - 6) header.classList.remove("is-hidden");
    if (Math.abs(y - lastY) > 6) lastY = y;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  // Si el teclado lleva el foco a la barra, se muestra.
  header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
}

function setupMenu() {
  menuButton?.addEventListener("click", () => {
    const isOpen = mainMenu.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", isOpen.toString());
  });
}

function setupContactLinks() {
  const whatsappUrl = `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(siteConfig.whatsappMessage)}`;

  if (whatsappLink) whatsappLink.href = whatsappUrl;
  if (homeWhatsappLink) homeWhatsappLink.href = whatsappUrl;
  if (quoteFormLink) quoteFormLink.href = siteConfig.quoteFormUrl;
  if (quoteTopLink) quoteTopLink.href = siteConfig.quoteFormUrl;
  if (quoteStripLink) quoteStripLink.href = siteConfig.quoteFormUrl;
  if (heroQuoteLink) heroQuoteLink.href = siteConfig.quoteFormUrl;

  if (socialLinks) {
    socialLinks.innerHTML = siteConfig.socials.map(socialAnchor).join("");
  }

  if (aboutSocialLinks) {
    aboutSocialLinks.innerHTML = siteConfig.socials.map(socialAnchor).join("");
  }

  if (socialFooterLinks) {
    socialFooterLinks.innerHTML = [
      ...siteConfig.socials,
      { label: "WhatsApp", icon: "whatsapp", url: whatsappUrl, external: true },
    ].map(socialAnchor).join("");
  }
}

function setupServiceSliders() {
  serviceSliders.forEach((slider, sliderIndex) => {
    const image = slider.querySelector("img");
    const chosen = MEDIA.home && MEDIA.home[slider.dataset.category];
    if (chosen && chosen.length) slider.dataset.gallery = chosen.join("|");
    const gallery = shuffleItems(slider.dataset.gallery?.split("|").filter(Boolean) || []);
    if (image && gallery.length === 1) image.src = gallery[0];
    if (!image || gallery.length < 2) return;

    let activeIndex = 0;
    image.src = gallery[activeIndex];
    let intervalId;

    // Precarga la foto siguiente y cambia solo cuando está lista (sin saltos ni parpadeos)
    const preload = (src) => new Promise((resolve) => {
      const probe = new Image();
      probe.onload = probe.onerror = () => resolve();
      probe.src = src;
      if (probe.decode) probe.decode().then(resolve, resolve);
    });
    let busy = false;
    const showImage = async (direction) => {
      if (busy) return;
      busy = true;
      activeIndex = (activeIndex + direction + gallery.length) % gallery.length;
      const next = gallery[activeIndex];
      image.style.opacity = "0";
      await Promise.all([preload(next), new Promise((r) => window.setTimeout(r, 240))]);
      image.src = next;
      window.requestAnimationFrame(() => {
        image.style.opacity = "1";
        busy = false;
        preload(gallery[(activeIndex + 1) % gallery.length]);
      });
    };

    const restartAutoplay = () => {
      window.clearInterval(intervalId);
      intervalId = window.setInterval(() => showImage(1), 10000);
    };

    slider.querySelector(".previous")?.addEventListener("click", () => {
      showImage(-1);
      restartAutoplay();
    });

    slider.querySelector(".next")?.addEventListener("click", () => {
      showImage(1);
      restartAutoplay();
    });

    image.style.transition = "opacity 260ms ease, transform 700ms var(--ease)";
    restartAutoplay();
  });
}

renderFilters();
renderPortfolioIntro();
renderCategoryList();
renderAboutGallery();
setupImageSizeControl();
renderPortfolio();
setupLoadMore();
setupMasonryResize();
setupPortfolioIntroLinks();
setupCategoryLinks();
setupMenu();
setupAutoHideHeader();
setupContactLinks();
setupServiceSliders();
