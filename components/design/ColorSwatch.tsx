type ColorSwatchProps = {
  name: string;
  variable: string;
};

export function ColorSwatch({
  name,
  variable,
}: ColorSwatchProps) {
  return (
    <div className="color-swatch">
      <div
        className="color-swatch-sample"
        style={{
          backgroundColor: `var(${variable})`,
        }}
      />

      <div className="color-swatch-info">
        <strong>{name}</strong>
        <span>{variable}</span>
      </div>
    </div>
  );
}