'use client';

import * as React from 'react';
import Link from 'next/link';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, type Variants } from 'framer-motion';


import { cn } from '@/lib/utils';

const cardVariants = cva(
  'group relative flex flex-col overflow-hidden rounded-lg bg-cream text-card-foreground shadow-[0_2px_8px_rgba(61,53,48,0.08),0_8px_24px_rgba(61,53,48,0.06)] transition-all duration-300 ease-in-out hover:shadow-[0_4px_12px_rgba(61,53,48,0.12),0_16px_40px_rgba(61,53,48,0.10)]',
  {
    variants: {
      variant: {
        default: 'p-6',
        featured: 'flex-col md:flex-row',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface ServiceBlogCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onDrag' | 'onDragEnd' | 'onDragStart' | 'onAnimationStart'>,
    VariantProps<typeof cardVariants> {
  tag: string;
  price?: string;
  title: string;
  // Optional technical / clinical name shown in italic under the outcome
  // headline. Lets the card lead with the pain-point ("Goodbye to Shaving")
  // while keeping the searchable term ("Laser Hair Removal") visible.
  subtitle?: string;
  description: string;
  imageUrl?: string;
  href: string;
  consultRequired?: boolean;
}

const cardHover: Variants = {
  hover: {
    y: -5,
    transition: {
      duration: 0.2,
      ease: 'easeInOut',
    },
  },
};

const ServiceBlogCard = React.forwardRef<HTMLDivElement, ServiceBlogCardProps>(
  (
    {
      className,
      variant,
      tag,
      price,
      title,
      subtitle,
      description,
      imageUrl,
      href,
      consultRequired,
      ...props
    },
    ref
  ) => {

    const content = (
      <>
        {variant === 'featured' && imageUrl && (
          <div className="relative w-full overflow-hidden md:w-1/2 lg:w-3/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={title}
              className="h-full w-full object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
            />
          </div>
        )}

        <div className="flex flex-1 flex-col justify-center p-6 md:p-8">
          <div>
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase">
              <span className="rounded-full bg-forest/10 px-3 py-1 text-forest">
                {tag}
              </span>
              {price && (
                <span
                  className={cn(
                    'rounded-full px-3 py-1 font-medium',
                    consultRequired
                      ? 'bg-error/10 text-error'
                      : 'bg-forest/10 text-forest'
                  )}
                >
                  {price}
                </span>
              )}
            </div>

            <h3 className="mb-1 font-serif text-xl font-normal leading-tight text-warm-dark lg:text-2xl">
              <span className="bg-gradient-to-r from-forest to-forest bg-[length:0%_2px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]">
                {title}
              </span>
            </h3>

            {subtitle && (
              <p className="mb-3 font-sans text-sm italic text-warm-dark/55">
                {subtitle}
              </p>
            )}

            <p className={cn("font-sans text-base text-warm-dark/70 leading-relaxed", !subtitle && "mt-3")}>
              {description}
            </p>
          </div>

        </div>
      </>
    );

    return (
      <motion.div
        ref={ref}
        className={cn(cardVariants({ variant, className }))}
        variants={cardHover}
        whileHover="hover"
        {...props}
      >
        <Link
          href={href}
          className="absolute inset-0 z-10"
          aria-label={`Learn more about ${title}${subtitle ? `, ${subtitle}` : ""}`}
        >
          <span className="sr-only">Learn More</span>
        </Link>
        <div className="relative z-0 flex h-full w-full flex-col md:flex-row">
          {content}
        </div>
      </motion.div>
    );
  }
);

ServiceBlogCard.displayName = 'ServiceBlogCard';

export { ServiceBlogCard };
