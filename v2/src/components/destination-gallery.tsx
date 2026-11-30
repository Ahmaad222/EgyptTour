"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { BrochureImage } from "@/data/destination-brochures";

export function DestinationGallery({ images, title }: { images: BrochureImage[]; title: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") setActiveIndex((index) => index === null ? null : (index + 1) % images.length);
      if (event.key === "ArrowLeft") setActiveIndex((index) => index === null ? null : (index - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeIndex, images.length]);

  if (!images.length) return <div className="brochure-gallery-empty">A verified image for this site is not available in the current image library yet.</div>;

  const activeImage = activeIndex === null ? null : images[activeIndex];
  return <>
    <div className={`brochure-gallery${images.length === 1 ? " brochure-gallery--single" : images.length === 2 ? " brochure-gallery--double" : ""}`} role="group" aria-label={`${title} photo gallery`}>
      {images.map((photo, index) => <button className={`brochure-gallery__item${index === 0 ? " is-featured" : ""}`} key={`${photo.src}-${photo.caption}`} onClick={() => setActiveIndex(index)} type="button" aria-label={`Open image ${index + 1}: ${photo.caption}`}>
        <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 33vw" />
        <span>{photo.caption}</span>
      </button>)}
    </div>
    {activeImage && <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label={`${title} image viewer`} onClick={() => setActiveIndex(null)}>
      <button className="gallery-lightbox__close" type="button" onClick={() => setActiveIndex(null)} aria-label="Close image viewer">×</button>
      <button className="gallery-lightbox__previous" type="button" onClick={(event) => { event.stopPropagation(); setActiveIndex((index) => index === null ? null : (index - 1 + images.length) % images.length); }} aria-label="Previous image">‹</button>
      <figure onClick={(event) => event.stopPropagation()}>
        <div className="gallery-lightbox__image"><Image src={activeImage.src} alt={activeImage.alt} fill sizes="90vw" priority /></div>
        <figcaption>{activeImage.caption} · {activeIndex! + 1} / {images.length}</figcaption>
      </figure>
      <button className="gallery-lightbox__next" type="button" onClick={(event) => { event.stopPropagation(); setActiveIndex((index) => index === null ? null : (index + 1) % images.length); }} aria-label="Next image">›</button>
    </div>}
  </>;
}

export function BrochureActions({ destinationName }: { destinationName: string }) {
  return <div className="brochure-actions">
    <button className="button button-dark" type="button" onClick={() => window.print()}>Print / Save as PDF <span aria-hidden="true">↓</span></button>
    <span>Prepare a printable copy of the {destinationName} guide</span>
  </div>;
}
