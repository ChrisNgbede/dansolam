import React from 'react';
import { ShoppingBag, CreditCard, PackageCheck, Check } from 'lucide-react';

const steps = [
  ['Shopping Cart', ShoppingBag],
  ['Checkout', CreditCard],
  ['Confirmation', PackageCheck],
];

export default function CheckoutStepper({ currentStep = 1 }) {
  return (
    <ol className="purchase-progress" aria-label="Checkout progress">
      {steps.map(([label, Icon], index) => {
        const done = index + 1 < currentStep;
        const Symbol = done ? Check : Icon;
        return (
          <li key={label} aria-current={index + 1 === currentStep ? 'step' : undefined} className={done ? 'completed' : undefined}>
            <span><Symbol size={18} aria-hidden="true" /></span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
