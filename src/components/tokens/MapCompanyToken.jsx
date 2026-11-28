import Token from "@/components/tokens/Token";

// The token of a company on the map (a home or a reserved token): a plain
// token with the abbreviation of the company as its label, white unless the
// map gives it a color. abbrev is the name of the company.
const MapCompanyToken = ({ abbrev, label, color, labelColor, ...props }) => (
  <Token
    {...props}
    label={label ?? abbrev}
    color={color ?? "white"}
    labelColor={labelColor ?? (color ? undefined : "black")}
  />
);

export default MapCompanyToken;
