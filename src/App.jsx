import { useState } from 'react'
import CommercialSections from './components/CommercialSections'
import FinanceCalculator from './components/FinanceCalculator'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import LeadForms from './components/LeadForms'
import ModelComparator from './components/ModelComparator'
import UserRatings from './components/UserRatings'
import VehicleCatalog from './components/VehicleCatalog'
import { vehicles } from './data/vehicles'
import { clearDemoData, saveLead } from './lib/storage'

export default function App() {
  const [selectedVehicleId, setSelectedVehicleId] = useState('dolphin-mini')
  const [dataRevision, setDataRevision] = useState(0)

  const clearAllData = () => {
    clearDemoData()
    setDataRevision((current) => current + 1)
  }

  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <Header />
      <main id="contenido">
        <Hero />
        <VehicleCatalog vehicles={vehicles} selectedVehicleId={selectedVehicleId} onSelect={setSelectedVehicleId} />
        <ModelComparator vehicles={vehicles} />
        <FinanceCalculator vehicles={vehicles} selectedVehicleId={selectedVehicleId} onVehicleChange={setSelectedVehicleId} />
        <CommercialSections />
        <UserRatings
          vehicles={vehicles}
          selectedVehicleId={selectedVehicleId}
          onVehicleChange={setSelectedVehicleId}
          resetVersion={dataRevision}
        />
        <LeadForms vehicles={vehicles} selectedVehicleId={selectedVehicleId} onVehicleChange={setSelectedVehicleId} saveLead={saveLead} />
      </main>
      <Footer clearDemoData={clearAllData} />
    </>
  )
}
