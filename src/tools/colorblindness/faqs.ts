export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  {
    question: "What is colour blindness?",
    answer:
      "Colour blindness (more accurately colour vision deficiency) means one or more of the eye's three cone types either is missing or responds differently to light. Instead of seeing darkness, people with colour vision deficiency simply experience fewer distinct hues—causing certain pairs like red and green to collapse together.",
  },
  {
    question: "Which type is most common?",
    answer:
      "Red-green colour blindness (protanopia and deuteranopia) is the most common type overall. Blue-yellow confusion (tritanopia) is significantly rarer, while full achromatopsia (seeing only in greyscale shades) is very uncommon.",
  },
  {
    question: "Will this tell me if I am colour blind?",
    answer:
      "No. This tool simulates how a logo, image, or palette appears on screen to help designers catch clashing combinations—it is not a clinical diagnosis. See an optometrist or eye specialist for an Ishihara or medical vision test.",
  },
  {
    question: "What should I change if two colours merge?",
    answer:
      "Separate them in lightness (brightness) as well as hue—for example, make one colour much darker and the other much lighter—and pair colours with clear icons, labels, or borders so meaning never depends on colour alone.",
  },
  {
    question: "Is my image uploaded anywhere?",
    answer:
      "No. Every pixel matrix transform and palette export runs 100% locally in your browser using HTML5 Canvas. Your images and brand colours never leave your computer or phone.",
  },
];
