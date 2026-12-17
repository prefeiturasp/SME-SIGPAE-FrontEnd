import React, { useState } from "react";
import "./style.scss";

/**
 * @typedef {Object} TabProps
 * @property {number} [index]
 * @property {number} [activeIndex]
 * @property {Function} [setActiveIndex]
 * @property {string} [title]
 */

/**
 * @param {TabProps} props
 */
const Tab = ({ index, activeIndex, setActiveIndex, title }) => {
  const active = index === activeIndex;
  return (
    <div
      onClick={() => setActiveIndex(index)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setActiveIndex(index);
        }
      }}
      role="button"
      tabIndex={0}
      aria-pressed={active}
      className={`tab col ${active ? "active" : "inactive"}`}
    >
      {title}
    </div>
  );
};

/**
 * @typedef {Object} TabsProps
 * @property {Array<string>} [tabs]
 * @property {React.ReactNode} [children]
 */

/**
 * @param {TabsProps} props
 */
const Tabs = ({ tabs, children }) => {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="tabs-container">
      <div className="tabs">
        <div className="row">
          {tabs.map((tab, index) => (
            <Tab
              key={index}
              index={index}
              activeIndex={activeIndex}
              setActiveIndex={setActiveIndex}
              title={tab}
            />
          ))}
        </div>
      </div>
      {children({ activeIndex })}
    </div>
  );
};

export default Tabs;
