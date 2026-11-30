import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Décalage en millisecondes pour un effet en cascade. */
  delay?: number;
  /** Distance de glissement en pixels. */
  distance?: number;
}

/**
 * Révèle son contenu quand il entre dans le viewport.
 * Respecte prefers-reduced-motion et ne rejoue pas l'animation.
 */
export default function Reveal({ children, className, delay = 0, distance = 24 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn('reveal', visible && 'reveal-visible', className)}
      style={
        {
          transitionDelay: `${delay}ms`,
          '--reveal-distance': `${distance}px`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
