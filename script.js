/* ===================================================================
   Resin Art Studio â€” Interactive JavaScript
   =================================================================== */

/* ===================================================================
   ANALYTICS TRACKER â€” feeds data to Admin Dashboard
   =================================================================== */
(function () {
  const KEYS = {
    SESSION_LOG:  'hra_sessions',
    ACTIVITY:     'hra_activity',
    PAGE_STATS:   'hra_page_stats',
    DEVICE_STATS: 'hra_device_stats',
    INQUIRIES:    'hra_inquiries',
    NEW_INQUIRIES:'hra_new_inq',
  };

  function safeGet(key, def) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }
  function todayKey() { return new Date().toISOString().split('T')[0]; }

  // â€” Record visit â€”
  function recordVisit() {
    const log = safeGet(KEYS.SESSION_LOG, {});
    const today = todayKey();
    if (!log[today]) log[today] = { visits: 0, pageviews: 0 };
    
    // Only count unique session visits
    if (!sessionStorage.getItem('hra_session_active')) {
        log[today].visits += 1;
        sessionStorage.setItem('hra_session_active', '1');
        recordActivity('ðŸ‘¤', 'New Visitor', 'Arrived at website');
        // Real-time Global Counter API
        fetch('https://api.counterapi.dev/v1/resinart_studio/visitors/up').catch(()=>{});
    }
    
    log[today].pageviews += 1;
    fetch('https://api.counterapi.dev/v1/resinart_studio/pageviews/up').catch(()=>{});
    
    safeSet(KEYS.SESSION_LOG, log);
  }

  // â€” Google Analytics Integration â€”
  function initGA() {
    const gaId = safeGet('hra_ga_id', null) || localStorage.getItem('hra_ga_id');
    if (!gaId) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${gaId.replace(/"/g, '')}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', gaId.replace(/"/g, ''));
  }

  // â€” Record page section view â€”
  function recordPageView(sectionName) {
    const log = safeGet(KEYS.SESSION_LOG, {});
    const today = todayKey();
    if (!log[today]) log[today] = { visits: 0, pageviews: 0 };
    log[today].pageviews += 1;
    safeSet(KEYS.SESSION_LOG, log);

    const pages = safeGet(KEYS.PAGE_STATS, {});
    pages[sectionName] = (pages[sectionName] || 0) + 1;
    safeSet(KEYS.PAGE_STATS, pages);
  }

  // â€” Record activity â€”
  function recordActivity(icon, title, subtitle) {
    const activities = safeGet(KEYS.ACTIVITY, []);
    activities.push({ icon, title, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ' Â· ' + subtitle });
    if (activities.length > 50) activities.shift();
    safeSet(KEYS.ACTIVITY, activities);
  }

  // â€” Device detection â€”
  function recordDevice() {
    const stats = safeGet(KEYS.DEVICE_STATS, { mobile: 0, desktop: 0, tablet: 0 });
    const ua = navigator.userAgent;
    if (/tablet|ipad|playbook|silk/i.test(ua)) stats.tablet++;
    else if (/mobile|iphone|ipod|android|blackberry|opera mini|windows mobile/i.test(ua)) stats.mobile++;
    else stats.desktop++;
    safeSet(KEYS.DEVICE_STATS, stats);
  }

  // â€” Store contact form inquiry â€”
  window._saveInquiry = function(data) {
    const inquiries = safeGet(KEYS.INQUIRIES, []);
    inquiries.push({
      id: 'inq_' + Date.now(),
      ...data,
      timestamp: Date.now(),
      status: 'unread',
    });
    safeSet(KEYS.INQUIRIES, inquiries);
    const count = safeGet(KEYS.NEW_INQUIRIES, 0) + 1;
    safeSet(KEYS.NEW_INQUIRIES, count);
    recordActivity('ðŸ“©', 'New Inquiry', `From ${data.name || 'visitor'}`);
  };

  // â€” Section scroll observer â€”
  const sectionNames = {
    hero: 'Home', about: 'About Us', products: 'Collections',
    custom: 'Custom Orders', gallery: 'Gallery',
    testimonials: 'Testimonials', instagram: 'Instagram', contact: 'Contact',
  };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        const name = sectionNames[id] || id;
        recordPageView(name);
      }
    });
  }, { threshold: 0.4 });

  document.querySelectorAll('section[id]').forEach(sec => sectionObserver.observe(sec));

  // On load
  recordVisit();
  recordDevice();
  initGA();
})();

/* ===================================================================
   MAIN SITE SCRIPTS
   =================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ===== PRELOADER =====
  const preloader = document.getElementById('preloader');
  window.addEventListener('load', () => {
    setTimeout(() => {
      preloader.classList.add('hidden');
    }, 2200);
  });

  // Fallback preloader removal
  setTimeout(() => {
    preloader.classList.add('hidden');
  }, 4000);

  // ===== FLOATING PARTICLES =====
  const particlesContainer = document.getElementById('particles');
  function createParticles() {
    for (let i = 0; i < 30; i++) {
      const particle = document.createElement('div');
      particle.classList.add('particle');
      particle.style.left = Math.random() * 100 + '%';
      particle.style.animationDelay = Math.random() * 8 + 's';
      particle.style.animationDuration = (6 + Math.random() * 6) + 's';
      particle.style.width = (3 + Math.random() * 5) + 'px';
      particle.style.height = particle.style.width;
      particle.style.opacity = 0.1 + Math.random() * 0.3;
      particlesContainer.appendChild(particle);
    }
  }
  createParticles();

  // ===== NAVBAR SCROLL EFFECT =====
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('backToTop');

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;

    // Navbar background
    if (scrollY > 80) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // Back to top button
    if (scrollY > 600) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }
  });

  // Back to top click
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ===== HAMBURGER MENU =====
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('active');
  });

  // Close mobile menu on link click
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('active');
      navLinks.classList.remove('active');
    });
  });

  // Close mobile menu on outside click
  document.addEventListener('click', (e) => {
    if (!navbar.contains(e.target) && navLinks.classList.contains('active')) {
      hamburger.classList.remove('active');
      navLinks.classList.remove('active');
    }
  });

  // ===== SMOOTH SCROLL FOR ANCHOR LINKS =====
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        const offsetTop = target.offsetTop - 80;
        window.scrollTo({
          top: offsetTop,
          behavior: 'smooth'
        });
      }
    });
  });

  // ===== SCROLL REVEAL ANIMATION =====
  const revealElements = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  revealElements.forEach(el => revealObserver.observe(el));

  // ===== GALLERY LIGHTBOX =====
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const galleryItems = document.querySelectorAll('.gallery-item');

  let currentGalleryIndex = 0;
  const galleryImages = [];

  galleryItems.forEach((item, index) => {
    const img = item.querySelector('img');
    galleryImages.push(img.src);

    item.addEventListener('click', () => {
      currentGalleryIndex = index;
      openLightbox(currentGalleryIndex);
    });
  });

  function openLightbox(index) {
    lightboxImg.src = galleryImages[index];
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  lightboxPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    currentGalleryIndex = (currentGalleryIndex - 1 + galleryImages.length) % galleryImages.length;
    lightboxImg.src = galleryImages[currentGalleryIndex];
  });

  lightboxNext.addEventListener('click', (e) => {
    e.stopPropagation();
    currentGalleryIndex = (currentGalleryIndex + 1) % galleryImages.length;
    lightboxImg.src = galleryImages[currentGalleryIndex];
  });

  // Keyboard navigation for lightbox
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') {
      currentGalleryIndex = (currentGalleryIndex - 1 + galleryImages.length) % galleryImages.length;
      lightboxImg.src = galleryImages[currentGalleryIndex];
    }
    if (e.key === 'ArrowRight') {
      currentGalleryIndex = (currentGalleryIndex + 1) % galleryImages.length;
      lightboxImg.src = galleryImages[currentGalleryIndex];
    }
  });

  // ===== TESTIMONIALS CAROUSEL =====
  const track = document.getElementById('testimonialTrack');
  const dotsContainer = document.getElementById('testimonialDots');
  const testimonialCards = track.querySelectorAll('.testimonial-card');
  let currentTestimonial = 0;
  let testimonialInterval;

  // Create dots
  testimonialCards.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.classList.add('testimonial-dot');
    if (i === 0) dot.classList.add('active');
    dot.addEventListener('click', () => goToTestimonial(i));
    dotsContainer.appendChild(dot);
  });

  function goToTestimonial(index) {
    currentTestimonial = index;
    track.style.transform = `translateX(-${index * 100}%)`;
    dotsContainer.querySelectorAll('.testimonial-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  }

  function nextTestimonial() {
    currentTestimonial = (currentTestimonial + 1) % testimonialCards.length;
    goToTestimonial(currentTestimonial);
  }

  // Auto-play testimonials
  function startAutoPlay() {
    testimonialInterval = setInterval(nextTestimonial, 5000);
  }

  startAutoPlay();

  // Pause on hover
  const testimonialContainer = document.querySelector('.testimonials-container');
  testimonialContainer.addEventListener('mouseenter', () => clearInterval(testimonialInterval));
  testimonialContainer.addEventListener('mouseleave', startAutoPlay);

  // Touch swipe for testimonials
  let touchStartX = 0;
  let touchEndX = 0;

  testimonialContainer.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });

  testimonialContainer.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    if (touchStartX - touchEndX > 50) {
      // Swipe left
      currentTestimonial = (currentTestimonial + 1) % testimonialCards.length;
      goToTestimonial(currentTestimonial);
    } else if (touchEndX - touchStartX > 50) {
      // Swipe right
      currentTestimonial = (currentTestimonial - 1 + testimonialCards.length) % testimonialCards.length;
      goToTestimonial(currentTestimonial);
    }
  });

  // ===== CONTACT FORM â†’ WhatsApp + Admin Dashboard =====
  const contactForm = document.getElementById('contactForm');

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('form-name').value;
    const phone = document.getElementById('form-phone').value;
    const email = document.getElementById('form-email').value;
    const product = document.getElementById('form-product').value;
    const message = document.getElementById('form-message').value;

    // Save to admin dashboard inquiry inbox
    if (typeof window._saveInquiry === 'function') {
      window._saveInquiry({ name, phone, email, product, message });
    }

    let whatsappMsg = `Hi! ðŸ‘‹\n\n`;
    whatsappMsg += `*Name:* ${name}\n`;
    if (phone) whatsappMsg += `*Phone:* ${phone}\n`;
    if (email) whatsappMsg += `*Email:* ${email}\n`;
    if (product) whatsappMsg += `*Interested In:* ${product}\n`;
    if (message) whatsappMsg += `\n*Message:*\n${message}\n`;
    whatsappMsg += `\n_Sent from Resin Art Studio website_ âœ¨`;

    const encodedMsg = encodeURIComponent(whatsappMsg);
    window.open(`https://wa.me/919960262666?text=${encodedMsg}`, '_blank');

    // Visual feedback
    const btn = document.getElementById('form-submit-btn');
    btn.textContent = 'Message Sent! âœ…';
    btn.style.background = '#25D366';
    setTimeout(() => {
      btn.textContent = 'Send via WhatsApp âœ¨';
      btn.style.background = '';
      contactForm.reset();
    }, 3000);
  });

  // ===== ACTIVE NAV LINK HIGHLIGHTING =====
  const sections = document.querySelectorAll('section[id]');
  const navLinkElements = document.querySelectorAll('.nav-links a[href^="#"]');

  function updateActiveLink() {
    const scrollPos = window.scrollY + 150;

    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navLinkElements.forEach(link => {
          link.style.color = '';
          if (link.getAttribute('href') === `#${id}`) {
            link.style.color = 'var(--color-gold)';
          }
        });
      }
    });
  }

  window.addEventListener('scroll', updateActiveLink);

  // ===== PARALLAX SUBTLE EFFECT ON HERO =====
  const heroImage = document.querySelector('.hero-image');
  const heroText = document.querySelector('.hero-text');

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    if (scrollY < window.innerHeight) {
      const parallaxValue = scrollY * 0.15;
      if (heroImage) heroImage.style.transform = `translateY(${parallaxValue}px)`;
      if (heroText) heroText.style.transform = `translateY(${parallaxValue * 0.5}px)`;
    }
  });

  // ===== CURSOR GLOW EFFECT =====
  const cursorGlow = document.createElement('div');
  cursorGlow.style.cssText = `
    position: fixed;
    width: 300px;
    height: 300px;
    background: radial-gradient(circle, rgba(197, 160, 68, 0.06) 0%, transparent 70%);
    border-radius: 50%;
    pointer-events: none;
    z-index: 0;
    transition: transform 0.3s ease;
    transform: translate(-50%, -50%);
  `;
  document.body.appendChild(cursorGlow);

  document.addEventListener('mousemove', (e) => {
    cursorGlow.style.left = e.clientX + 'px';
    cursorGlow.style.top = e.clientY + 'px';
  });

  // ===== COUNTER ANIMATION FOR STATS =====
  function animateCounter(el, target) {
    let current = 0;
    const increment = target / 60;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      el.textContent = Math.floor(current) + '+';
    }, 25);
  }

  // ===== IMAGE LAZY LOADING ENHANCEMENT =====
  const lazyImages = document.querySelectorAll('img[loading="lazy"]');
  const imageObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        
        const showImg = () => {
          img.style.transition = 'opacity 0.5s ease';
          img.style.opacity = '1';
        };

        if (img.complete) {
          showImg();
        } else {
          img.style.opacity = '0';
          img.onload = showImg;
        }
        
        imageObserver.unobserve(img);
      }
    });
  });

  lazyImages.forEach(img => imageObserver.observe(img));

  // ===== SAKURA FLOWER ANIMATION =====
  const sakuraContainer = document.getElementById('sakuraContainer');
  if (sakuraContainer) {
    function createPetal() {
      const petal = document.createElement('div');
      petal.classList.add('petal');
      
      const size = Math.random() * 10 + 5; 
      petal.style.width = `${size}px`;
      petal.style.height = `${size}px`;
      
      petal.style.left = `${Math.random() * 100}%`;
      
      const duration = Math.random() * 5 + 4; 
      petal.style.animationDuration = `${duration}s, ${Math.random() * 2 + 1}s`;
      
      sakuraContainer.appendChild(petal);
      
      setTimeout(() => {
        petal.remove();
      }, duration * 1000);
    }
    
    // Create new petals constantly
    setInterval(createPetal, 400);
  }

  // ===== AMBIENT MUSIC PLAYER (Audio Element) =====
  const audioToggle = document.getElementById('audioToggle');
  const audioIcon = audioToggle ? audioToggle.querySelector('.audio-icon') : null;
  let isPlaying = false;
  
  // Use a calm, high-quality, royalty-free lofi aesthetic track (Lofi Study by FASSounds)
  const bgMusic = new Audio('https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3');
  bgMusic.loop = true;
  bgMusic.volume = 0.2; // Soft, relaxing volume

  function playAmbientMusic() {
    bgMusic.play().catch(e => console.log('Audio play blocked:', e));
    isPlaying = true;
    if (audioIcon && audioToggle) {
      audioIcon.textContent = '🎵';
      audioToggle.classList.add('is-playing');
    }
  }

  function stopAmbientMusic() {
    bgMusic.pause();
    isPlaying = false;
    if (audioIcon && audioToggle) {
      audioIcon.textContent = '🔇';
      audioToggle.classList.remove('is-playing');
    }
  }

  if (audioToggle) {
    audioToggle.addEventListener('click', () => {
      if (isPlaying) {
        stopAmbientMusic();
      } else {
        playAmbientMusic();
      }
    });
  }

  // Auto-play softly on first interaction
  let hasInteractedWithAudio = false;
  document.addEventListener('click', (e) => {
    // Prevent starting if clicking the toggle button itself (handled above)
    if (e.target.closest('#audioToggle')) return;
    if (!hasInteractedWithAudio && !isPlaying) {
      hasInteractedWithAudio = true;
      playAmbientMusic();
    }
  }, { once: true });

  console.log('✨ Resin Art Studio — Website Loaded Successfully!');
});


