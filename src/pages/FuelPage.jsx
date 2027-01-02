import { useState } from "react";
import PageHeader, { Segmented } from "../components/ui/PageHeader.jsx";
import FuelCalcTab from "../components/FuelCalcTab.jsx";
import EatingTab from "../components/EatingTab.jsx";
import GroceryTab from "../components/GroceryTab.jsx";

const TABS = [{ id: "calc", label: "Calculator" }, { id: "eating", label: "Eating" }, { id: "grocery", label: "Grocery" }];
const SAY = { calc: ["Fuel the long run.", "Practice race day."], eating: ["Eat early.", "Run at six."], grocery: ["Stock the", "chuck wagon."] };

export default function FuelPage({ zones, healthWeight }) {
  const [tab, setTab] = useState("calc");
  return (
    <>
      <PageHeader context="Fuel" lead={SAY[tab][0]} rest={SAY[tab][1]}>
        <Segmented label="Fuel section" options={TABS} value={tab} onChange={setTab} />
      </PageHeader>
      {tab === "calc" && <FuelCalcTab zones={zones} healthWeight={healthWeight} />}
      {tab === "eating" && <EatingTab />}
      {tab === "grocery" && <GroceryTab />}
    </>
  );
}
