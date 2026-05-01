/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, useScroll, useTransform, useSpring, useMotionValue, AnimatePresence } from 'motion/react';

// --- Custom Cursor Component (LERP) ---
const CustomCursor = ({ isHoveringInteractable }: { isHoveringInteractable: boolean }) => {
  const dotX = useMotionValue(0);
  const dotY = useMotionValue(0);
  const ringX = useSpring(dotX, { damping: 20, stiffness: 250 });
  const ringY = useSpring(dotY, { damping: 20, stiffness: 250 });

  useEffect(() => {
    const move = (e: MouseEvent) => {
      dotX.set(e.clientX);
      dotY.set(e.clientY);
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, [dotX, dotY]);

  return (
    <>
      <motion.div
        className="fixed top-0 left-0 w-2 h-2 bg-amber rounded-full pointer-events-none z-[10000]"
        style={{ x: dotX, y: dotY, translateX: '-50%', translateY: '-50%' }}
      />
      <motion.div
        className="fixed top-0 left-0 border border-amber pointer-events-none z-[9999] flex items-center justify-center overflow-hidden"
        animate={{
          width: isHoveringInteractable ? 80 : 40,
          height: isHoveringInteractable ? 80 : 40,
          backgroundColor: isHoveringInteractable ? 'rgba(212, 138, 53, 0.8)' : 'rgba(212, 138, 53, 0)',
          borderColor: isHoveringInteractable ? 'rgba(212, 138, 53, 1)' : 'rgba(212, 138, 53, 0.5)',
        }}
        style={{ x: ringX, y: ringY, translateX: '-50%', translateY: '-50%', borderRadius: '50%' }}
      >
        <AnimatePresence>
          {isHoveringInteractable && (
            <motion.span
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              className="text-[10px] font-bold text-forest uppercase tracking-widest"
            >
              Ver
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
};

// --- Magnetic Component Wrapper ---
const Magnetic = ({ children, className }: { children: React.ReactNode, className?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { damping: 20, stiffness: 150 });
  const springY = useSpring(y, { damping: 20, stiffness: 150 });

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!ref.current) return;
    const { left, top, width, height } = ref.current.getBoundingClientRect();
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const distanceX = e.clientX - centerX;
    const distanceY = e.clientY - centerY;
    x.set(distanceX * 0.4);
    y.set(distanceY * 0.4);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
    >
      {children}
    </motion.div>
  );
};

// --- Background Canvas (Particles + Flashlight) ---
const ForestCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const { scrollY } = useScroll();
  const scrollVelocity = useRef(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', handleMouseMove);

    let lastScroll = window.scrollY;
    const handleScroll = () => {
      const currentScroll = window.scrollY;
      scrollVelocity.current = Math.abs(currentScroll - lastScroll);
      lastScroll = currentScroll;
    };
    window.addEventListener('scroll', handleScroll);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles: Particle[] = [];
    const particleCount = 100;

    class Particle {
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;

      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.size = Math.random() * 2 + 1;
        this.speedX = Math.random() * 1 - 0.5;
        this.speedY = Math.random() * 1 + 0.5;
      }

      update() {
        // Scroll influence
        const factor = 1 + scrollVelocity.current * 0.1;
        this.y -= this.speedY * factor;
        this.x += this.speedX;

        // Mouse avoidance
        const dx = mouseRef.current.x - this.x;
        const dy = mouseRef.current.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 150) {
          const angle = Math.atan2(dy, dx);
          this.x -= Math.cos(angle) * 2;
          this.y -= Math.sin(angle) * 2;
        }

        if (this.y < -10) this.y = height + 10;
        if (this.x < -10) this.x = width + 10;
        if (this.x > width + 10) this.x = -10;
      }

      draw() {
        if (!ctx) return;
        ctx.fillStyle = 'rgba(212, 138, 53, 0.4)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const render = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      // Flashlight effect
      const gradient = ctx.createRadialGradient(
        mouseRef.current.x,
        mouseRef.current.y,
        0,
        mouseRef.current.x,
        mouseRef.current.y,
        400
      );
      gradient.addColorStop(0, 'rgba(212, 138, 53, 0.15)');
      gradient.addColorStop(1, 'rgba(10, 15, 13, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      particles.forEach((p) => {
        p.update();
        p.draw();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full pointer-events-none z-[1]" />;
};

// --- Product Card (Holographic 3D Effect) ---
interface ProductCardProps {
  product: any;
  index: number;
  onHover: (h: boolean) => void;
  key?: any; // To satisfy pedantic TS checks if needed, although React handles this
}

const ProductCard = ({ product, index, onHover }: ProductCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 100, damping: 30 });
  const y = useSpring(0, { stiffness: 100, damping: 30 });
  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);

  const lightX = useSpring(0, { stiffness: 100, damping: 30 });
  const lightY = useSpring(0, { stiffness: 100, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set(e.clientX - centerX);
    y.set(e.clientY - centerY);

    // Light position relative to card
    lightX.set(((e.clientX - rect.left) / rect.width) * 100);
    lightY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    onHover(false);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={handleMouseLeave}
      className={`flex flex-col md:flex-row items-center gap-12 py-32 ${index % 2 !== 0 ? 'md:flex-row-reverse' : ''}`}
      style={{ perspective: 1000 }}
    >
      <motion.div
        className="relative w-full max-w-[450px] aspect-[4/5] bg-forest rounded-lg overflow-hidden group shadow-2xl"
        style={{ rotateX, rotateY }}
      >
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-110"
          onError={(e) => {
            const seeds: { [key: string]: string } = {
              "Jazmín": "jasmine",
              "Lavanda": "lavender",
              "Rosa": "rose",
              "Menta": "mint"
            };
            (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${seeds[product.name] || 'botany'}/800/1000`;
          }}
          referrerPolicy="no-referrer"
        />
        {/* Dynamic Light Overlay */}
        <motion.div
          className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: useTransform(
              [lightX, lightY],
              ([lx, ly]: any) => `radial-gradient(circle at ${lx}% ${ly}%, rgba(255,255,255,0.4) 0%, transparent 80%)`
            ),
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest/80 to-transparent flex flex-col justify-end p-8">
          <span className="text-amber font-ui uppercase text-[10px] tracking-widest mb-2">{product.category}</span>
          <h3 className="text-4xl text-cream italic">{product.name}</h3>
        </div>
      </motion.div>

      <div className="max-w-md">
        <motion.p
          initial={{ opacity: 0, x: index % 2 === 0 ? 50 : -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="text-cream/70 text-lg leading-relaxed font-light mb-8 italic"
        >
          {product.description}
        </motion.p>
        <Magnetic>
          <button className="group relative border border-cream/20 px-8 py-3 uppercase text-[11px] tracking-widest overflow-hidden">
            <span className="relative z-10 transition-colors group-hover:text-forest">Comprar Ahora</span>
            <div className="absolute inset-0 bg-amber translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out z-0" />
          </button>
        </Magnetic>
      </div>
    </motion.div>
  );
};

export default function App() {
  const [isHovering, setIsHovering] = useState(false);
  const { scrollY } = useScroll();
  const titleZ = useTransform(scrollY, [0, 800], [0, -500]);
  const titleOpacity = useTransform(scrollY, [0, 600], [1, 0]);

  const products = useMemo(() => [
    {
      name: "Jazmín",
      category: "Floral Deep",
      image: "/FOTOS/jazmin.png",
      description: "Recolectado bajo la luna nueva, este extracto de jazmín exhala una fragancia hipnótica que aquieta el espíritu."
    },
    {
      name: "Lavanda",
      category: "Resin Warm",
      image: "/FOTOS/lavanda.png",
      description: "Una resina fósil destilada rítmicamente hasta obtener una calidez áurea que envuelve los sentidos."
    },
    {
      name: "Rosa",
      category: "Frost Petal",
      image: "/FOTOS/rosa.png",
      description: "La resistencia de la rosa silvestre ante el invierno, capturada en una esencia gélida pero intensamente romántica."
    },
    {
      name: "Menta",
      category: "Fresh Forest",
      image: "/FOTOS/menta.png",
      description: "Una oleada de frescura botánica que despierta la mente y despeja los canales de la percepción sensorial."
    }
  ], []);

  // Parallax Mouse Background
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const bgX = useTransform(mouseX, [0, 2000], [20, -20]);
  const bgY = useTransform(mouseY, [0, 1000], [20, -20]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  return (
    <div className="relative min-h-screen">
      <CustomCursor isHoveringInteractable={isHovering} />
      <div className="noise-overlay" />
      <ForestCanvas />

      {/* Hero Forest Parallax Image */}
      <motion.div 
        style={{ x: bgX, y: bgY, scale: 1.1 }}
        className="fixed inset-0 z-0 brightness-[0.3]"
      >
        <img 
          src="/FOTOS/FONDO.jfif" 
          alt="Dark Forest" 
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "https://picsum.photos/seed/dark-forest-luxury/1920/1080?blur=4";
          }}
          referrerPolicy="no-referrer"
        />
      </motion.div>

      {/* Navigation (4 corners) */}
      <nav className="fixed inset-0 pointer-events-none z-[100] text-cream uppercase text-[10px] tracking-elite font-bold p-12">
        <div className="absolute top-12 left-12">
          <Magnetic className="pointer-events-auto">
            <span onMouseEnter={() => setIsHovering(true)} onMouseLeave={() => setIsHovering(false)}>Aetheria</span>
          </Magnetic>
        </div>
        <div className="absolute top-12 right-12">
          <Magnetic className="pointer-events-auto">
            <span onMouseEnter={() => setIsHovering(true)} onMouseLeave={() => setIsHovering(false)}>Colección</span>
          </Magnetic>
        </div>
        <div className="absolute bottom-12 left-12">
          <Magnetic className="pointer-events-auto">
            <span onMouseEnter={() => setIsHovering(true)} onMouseLeave={() => setIsHovering(false)}>Journal</span>
          </Magnetic>
        </div>
        <div className="absolute bottom-12 right-12">
          <Magnetic className="pointer-events-auto">
            <span onMouseEnter={() => setIsHovering(true)} onMouseLeave={() => setIsHovering(false)}>Carrito (0)</span>
          </Magnetic>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-10">
        {/* Hero Section */}
        <section className="h-screen flex flex-col items-center justify-center text-center px-8" style={{ perspective: '1000px' }}>
          <motion.div style={{ translateZ: titleZ, opacity: titleOpacity }}>
            <motion.span 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-amber tracking-elite text-xs uppercase mb-8 block font-ui"
            >
              Destilados de la Profundidad
            </motion.span>
            <motion.h1 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 1.5 }}
              className="text-7xl md:text-[120px] leading-none mb-4 italic"
            >
              Aetheria <br /> <span className="font-sans font-bold not-italic">Botanics</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="max-w-xl text-cream/50 text-sm md:text-base leading-relaxed tracking-widest font-ui"
            >
              ACEITES ESENCIALES PARA ALMAS QUE BUSCAN EL RETORNO AL ORIGEN.
            </motion.p>
          </motion.div>
        </section>

        {/* Video Section */}
        <section className="relative max-w-[1200px] mx-auto px-12 py-32 z-10">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1 }}
            className="relative group"
          >
            <div className="mb-12 text-center">
              <span className="text-amber tracking-elite text-[10px] uppercase mb-4 block font-ui">El Proceso</span>
              <h2 className="text-4xl italic text-cream">Esencia en Movimiento</h2>
            </div>
            <div className="relative aspect-video bg-forest/40 rounded-lg overflow-hidden shadow-2xl border border-cream/5">
              <iframe
                className="w-full h-full"
                src="https://www.youtube.com/embed/Yn30w-u_oHc"
                title="Esencia en Movimiento"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              ></iframe>
            </div>
          </motion.div>
        </section>

        {/* Products Section */}
        <section className="max-w-[1400px] mx-auto px-12 py-32">
          <div className="mb-24 flex items-center justify-between">
            <h2 className="text-5xl italic">Colección Ritual</h2>
            <div className="w-[1px] h-32 bg-amber/30 hidden md:block" />
          </div>

          {products.map((product, i) => (
            <ProductCard 
              key={product.name} 
              product={product} 
              index={i} 
              onHover={setIsHovering} 
            />
          ))}
        </section>

        {/* Closing Section */}
        <section className="h-screen flex flex-col items-center justify-center text-center px-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="max-w-3xl"
          >
             <h2 className="text-6xl md:text-8xl italic mb-12">Capture la luz <br /> de la tierra.</h2>
             <Magnetic className="mx-auto inline-block">
               <button 
                onMouseEnter={() => setIsHovering(true)} 
                onMouseLeave={() => setIsHovering(false)}
                className="w-40 h-40 rounded-full border border-amber/50 flex items-center justify-center text-[10px] uppercase tracking-elite hover:bg-amber hover:text-forest transition-colors duration-700"
               >
                 Inscribirse
               </button>
             </Magnetic>
          </motion.div>
        </section>
      </div>

      {/* Micro-label rail */}
      <div className="fixed top-1/2 -right-4 vertical-rl -translate-y-1/2 opacity-20 text-[8px] tracking-[0.5em] uppercase pointer-events-none hidden xl:block">
        &copy; 2026 aetheria botanics &bull; organic origin &bull; micro-distilled
      </div>
    </div>
  );
}

