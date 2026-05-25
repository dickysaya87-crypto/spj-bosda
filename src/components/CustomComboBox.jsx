import React, { useState, useEffect, useRef } from 'react';
import { IconChevronDown } from './Icons';

const CustomComboBox = ({ name, value, defaultValue, onChange, options, placeholder, required, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value !== undefined ? value : (defaultValue || ''));
  const [isTyping, setIsTyping] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (value !== undefined) setInputValue(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
        setIsTyping(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayOptions = isTyping && inputValue
    ? options.filter(opt => opt.toLowerCase().includes(inputValue.toLowerCase()))
    : options;

  return (
    <div ref={wrapperRef} className="relative w-full">
      <input
        type="text"
        name={name}
        value={inputValue}
        onChange={(e) => {
          setInputValue(e.target.value);
          setIsTyping(true);
          setIsOpen(true);
          if (onChange) onChange({ target: { name, value: e.target.value } });
        }}
        onFocus={() => { setIsOpen(true); setIsTyping(false); }}
        onClick={() => { setIsOpen(true); setIsTyping(false); }}
        className={`${className} pr-10`}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
      />
      <div
        className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer"
        onClick={() => { setIsOpen(!isOpen); setIsTyping(false); }}
      >
        <IconChevronDown size={18} className="text-gray-400 hover:text-gray-700 transition" />
      </div>

      {isOpen && (
        <ul className="absolute z-50 w-full bg-white border border-gray-300 rounded-lg shadow-2xl max-h-60 overflow-y-auto mt-1 top-full left-0">
          {displayOptions.length > 0
            ? displayOptions.map((opt, idx) => (
              <li
                key={idx}
                className="px-4 py-2.5 cursor-pointer hover:bg-blue-100 text-sm border-b border-gray-100 last:border-b-0 text-gray-700 transition"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setInputValue(opt);
                  setIsOpen(false);
                  setIsTyping(false);
                  if (onChange) onChange({ target: { name, value: opt } });
                }}
              >
                {opt}
              </li>
            ))
            : (
              <li
                className="px-4 py-2.5 text-sm text-gray-500 italic bg-gray-50"
                onMouseDown={(e) => { e.preventDefault(); setIsOpen(false); }}
              >
                Rincian manual digunakan: <span className="font-semibold text-gray-700">{inputValue}</span>
              </li>
            )
          }
        </ul>
      )}
    </div>
  );
};

export default CustomComboBox;
