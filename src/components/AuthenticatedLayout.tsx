'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import DashboardSidebar from './DashboardSidebar'
import DashboardHeader from './DashboardHeader'
import DashboardFooter from './DashboardFooter'
import WhatsAppGroupModal from './WhatsAppGroupModal'
import WelcomeMessageModal from './WelcomeMessageModal'

interface AuthenticatedLayoutProps {
  children: React.ReactNode
}

const AuthenticatedLayout = ({ children }: AuthenticatedLayoutProps) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showWelcomeModal, setShowWelcomeModal] = useState(false)
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false)
  const { user, loading, isFirstSignIn, dismissFirstSignIn } = useAuth()

  // The API says when to welcome a partner (their first two logins). Show it once per
  // login: clearing the flag stops the dashboard, agent and admin layouts, which each
  // mount their own copy of this component, from showing it again on every page.
  useEffect(() => {
    if (user && !loading && isFirstSignIn) {
      const timer = setTimeout(() => {
        setShowWelcomeModal(true)
        dismissFirstSignIn()
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [user, loading, isFirstSignIn, dismissFirstSignIn])

  // Check if we should show the WhatsApp modal after welcome message
  useEffect(() => {
    if (user && !loading && !showWelcomeModal) {
      const dontShowAgain = localStorage.getItem('whatsapp_modal_dont_show')
      const shownThisSession = sessionStorage.getItem('whatsapp_modal_shown')
      
      // Only show if user hasn't permanently dismissed it AND hasn't seen it this session
      if (!dontShowAgain && !shownThisSession) {
        // Small delay to let the dashboard load first (or after welcome closes)
        const timer = setTimeout(() => {
          setShowWhatsAppModal(true)
          // Mark as shown for this session
          sessionStorage.setItem('whatsapp_modal_shown', 'true')
        }, 1500)
        return () => clearTimeout(timer)
      }
    }
  }, [user, loading, showWelcomeModal])

  // Handle welcome modal close
  const handleWelcomeClose = () => {
    setShowWelcomeModal(false)
  }

  // Handle "don't show again" for WhatsApp modal
  const handleDontShowAgain = () => {
    localStorage.setItem('whatsapp_modal_dont_show', 'true')
    setShowWhatsAppModal(false)
  }

  // Handle regular close for WhatsApp modal (just for this session)
  const handleWhatsAppClose = () => {
    sessionStorage.setItem('whatsapp_modal_shown', 'true')
    setShowWhatsAppModal(false)
  }

  // Close mobile menu when resizing to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && mobileMenuOpen) {
        setMobileMenuOpen(false)
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [mobileMenuOpen])

  // Close mobile menu when clicking outside
  const handleOverlayClick = () => {
    setMobileMenuOpen(false)
  }

  // Toggle mobile menu
  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen)
  }

  // Close mobile menu on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [mobileMenuOpen])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pt-turquoise mx-auto mb-4"></div>
          <p className="text-pt-light-gray">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null // Will redirect by AuthProvider
  }

  return (
    <div className="min-h-screen bg-gray-50 flex w-full max-w-full overflow-x-hidden">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={handleOverlayClick}
        />
      )}
      
      {/* Desktop Sidebar - Stretches full page height */}
      <div className="hidden lg:block">
        <DashboardSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          isMobile={false}
          isOpen={true}
        />
      </div>

      {/* Mobile Sidebar */}
      <div className={`lg:hidden fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out ${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <DashboardSidebar 
          collapsed={false} 
          onToggle={toggleMobileMenu}
          isMobile={true}
          isOpen={mobileMenuOpen}
        />
      </div>
      
      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden ${
        sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
      } transition-all duration-300`}>
        {/* Header */}
        <DashboardHeader 
          onToggleMobileMenu={toggleMobileMenu}
        />
        
        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
          <div className="w-full max-w-full overflow-x-hidden">
            {children}
          </div>
        </main>
        
        {/* Footer */}
        <DashboardFooter />
      </div>

      {/* Welcome Message Modal - Shows for new users */}
      <WelcomeMessageModal 
        isOpen={showWelcomeModal}
        onClose={handleWelcomeClose}
        userName={user?.firstName || 'Partner'}
      />

      {/* WhatsApp Group Modal - Shows on login */}
      <WhatsAppGroupModal 
        isOpen={showWhatsAppModal} 
        onClose={handleWhatsAppClose}
        showDontShowAgain={true}
        onDontShowAgain={handleDontShowAgain}
      />
    </div>
  )
}

export default AuthenticatedLayout
