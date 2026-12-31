import { useState } from 'react';
import { CheckCircle2, HelpCircle, MessageSquareQuote, Users } from 'lucide-react';
import { PRODUCT_LIST } from '../data/products';
import type { TerresisProduct } from '../types';

export function PlaybookView() {
  const [selectedId, setSelectedId] = useState<TerresisProduct>('Manmag');
  const product = PRODUCT_LIST.find((p) => p.id === selectedId) || PRODUCT_LIST[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
            Terresis Product Playbook
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Field reference for Industrial Minerals positioning, discovery calls, and objection handling in India.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {PRODUCT_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                selectedId === item.id
                  ? 'bg-[#14532d] text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Spec Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#14532d]">
              {product.category}
            </p>
            <h2 className="mt-1 text-[24px] font-semibold tracking-tight text-slate-900">
              {product.name}
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
              {product.tagline}
            </p>
            <p className="mt-2 text-[12.5px] text-slate-500">{product.chemistry}</p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-[12px]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
              Typical Dosage
            </p>
            <p className="mt-1 max-w-[240px] font-medium text-slate-800">
              {product.typicalDosage}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {product.keySpecs.map((spec) => (
            <div
              key={spec.label}
              className="rounded-lg border border-slate-200 bg-slate-50/40 px-3.5 py-2.5"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                {spec.label}
              </p>
              <p className="mt-0.5 text-[12.5px] font-semibold text-slate-800">
                {spec.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Two-column Details */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-[14px] font-semibold text-slate-900">
            Target Applications (India & South Asia)
          </h3>
          <ul className="mt-3.5 space-y-2.5 text-[13px] leading-snug text-slate-700">
            {product.applications.map((app) => (
              <li key={app} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14532d]" />
                <span>{app}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <Users className="h-3.5 w-3.5" />
              Key Buyer Personas
            </div>
            <div className="flex flex-wrap gap-1.5">
              {product.buyerRoles.map((role) => (
                <span
                  key={role}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11.5px] font-medium text-slate-700"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-[14px] font-semibold text-slate-900">
            Commercial Value Drivers
          </h3>
          <ul className="mt-3.5 space-y-2.5 text-[13px] leading-snug text-slate-700">
            {product.valueProps.map((vp) => (
              <li key={vp} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14532d]" />
                <span>{vp}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[#14532d]" />
            <h3 className="text-[14px] font-semibold text-slate-900">
              Discovery Call Questions
            </h3>
          </div>
          <ol className="mt-3.5 space-y-2.5 text-[13px] leading-snug text-slate-700">
            {product.discoveryQuestions.map((q, i) => (
              <li key={q} className="flex items-start gap-2.5">
                <span className="tabular-nums mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eef5f0] text-[10.5px] font-semibold text-[#14532d]">
                  {i + 1}
                </span>
                <span>{q}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-4 w-4 text-[#14532d]" />
            <h3 className="text-[14px] font-semibold text-slate-900">
              Common Buyer Objections
            </h3>
          </div>
          <div className="mt-3.5 space-y-3">
            {product.objections.map((obj) => (
              <div
                key={obj.objection}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <p className="text-[12.5px] font-semibold text-slate-900">
                  &ldquo;{obj.objection}&rdquo;
                </p>
                <p className="mt-1.5 text-[12.5px] leading-snug text-slate-600">
                  {obj.response}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
