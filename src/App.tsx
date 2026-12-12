import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { TabBar, Icon } from './components/ui'
import { isConfigured } from './lib/supabase'
import { StoreProvider, useStore } from './lib/store'
import AddGarment from './pages/AddGarment'
import Closet from './pages/Closet'
import GarmentDetail from './pages/GarmentDetail'
import Login from './pages/Login'
import Outfits from './pages/Outfits'
import Profile from './pages/Profile'
import Saved from './pages/Saved'

const TAB_ROUTES = ['/', '/outfits', '/guardados', '/perfil']

function Shell() {
  const { session, ready } = useStore()
  const loc = useLocation()
  if (!ready) return null
  if (!session) return <Login />
  return (
    <>
      <Routes>
        <Route path="/" element={<Closet />} />
        <Route path="/agregar" element={<AddGarment />} />
        <Route path="/prenda/:id" element={<GarmentDetail />} />
        <Route path="/outfits" element={<Outfits />} />
        <Route path="/guardados" element={<Saved />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {TAB_ROUTES.includes(loc.pathname) && <TabBar />}
    </>
  )
}

function NotConfigured() {
  return (
    <div className="page no-tabs empty" style={{ paddingTop: '30dvh' }}>
      <div className="hanger">{Icon.hanger(40)}</div>
      <h2>Falta conectar Supabase</h2>
      <p className="muted">Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.</p>
    </div>
  )
}

export default function App() {
  if (!isConfigured) return <div className="app"><NotConfigured /></div>
  return (
    <div className="app">
      <StoreProvider>
        <HashRouter>
          <Shell />
        </HashRouter>
      </StoreProvider>
    </div>
  )
}
