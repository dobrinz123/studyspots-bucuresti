import { Icon } from "../icons";

// 5 stele alegibile (radiogroup nativ: sagetile schimba nota, Tab iese din grup).
export default function StarInput({
  name,
  label,
  hint,
  value,
  onChange,
}: {
  name: string;
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <fieldset className="star-input">
      <legend>
        {label} <span className="muted">({hint})</span>
      </legend>
      <div className="star-input-row">
        {[1, 2, 3, 4, 5].map((i) => (
          <label key={i} className={i <= value ? "on" : ""}>
            <input
              type="radio"
              name={name}
              value={i}
              checked={value === i}
              onChange={() => onChange(i)}
              aria-label={`${label}: ${i} din 5`}
            />
            <Icon name="star" size={24} />
          </label>
        ))}
        <span className="star-input-value" aria-hidden="true">
          {value > 0 ? `${value}/5` : "–"}
        </span>
      </div>
    </fieldset>
  );
}
