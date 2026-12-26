import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function UtilityDropdown({ label, value, options, onChange, Icon, noTranslateOptions = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const selected = options.find((option) => option.value === value) || options[0];

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    listRef.current?.querySelector('[role="option"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const moveFocus = (event, index) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const nextIndex = (index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
    listRef.current?.querySelectorAll('[role="option"]')[nextIndex]?.focus();
  };

  return (
    <div className="utility-dropdown" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`utility-dropdown-trigger ${open ? 'is-open' : ''}`}
        aria-label={`${label}: ${selected.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon size={15} aria-hidden="true" />
        <span className="utility-current-flag" aria-hidden="true">{selected.flag}</span>
        <span className="utility-current-code" data-no-translate>{selected.shortLabel}</span>
        <ChevronDown className="utility-chevron" size={13} aria-hidden="true" />
      </button>
      {open && <div className="utility-dropdown-menu" id={listId} role="listbox" aria-label={label} ref={listRef}>
        <div className="utility-menu-heading">{label}</div>
        {options.map((option, index) => <button
          type="button"
          role="option"
          aria-selected={option.value === value}
          className={`utility-option ${option.value === value ? 'is-selected' : ''}`}
          key={option.value}
          data-no-translate={noTranslateOptions ? '' : undefined}
          onClick={() => { onChange(option.value); setOpen(false); }}
          onKeyDown={(event) => moveFocus(event, index)}
        >
          <span className="utility-option-flag" aria-hidden="true">{option.flag}</span>
          <span className="utility-option-copy"><strong>{option.label}</strong><small>{option.detail}</small></span>
          {option.value === value && <span className="utility-option-check" aria-hidden="true">✓</span>}
        </button>)}
      </div>}
    </div>
  );
}
