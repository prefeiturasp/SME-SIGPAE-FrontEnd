import React, { Component } from "react";
import "./style.scss";

class Wizard extends Component {
  constructor(props) {
    super(props);
    this.state = {};
  }
  render() {
    const { currentStep, arrayOfObjects, nameItem, outerParam } = this.props;
    return (
      <ul className="wizard">
        {arrayOfObjects &&
          arrayOfObjects.map((item, index) => {
            const obterClassePasso = () => {
              if (index === currentStep) return "current-step";
              if (index < currentStep) return "past-step";
              if (index === currentStep + 1) return "next next-step";
              return "next-step";
            };
            return (
              <li key={index} className={obterClassePasso()}>
                <div>{item[outerParam][`${nameItem}`]}</div>
              </li>
            );
          })}
      </ul>
    );
  }
}

export default Wizard;
