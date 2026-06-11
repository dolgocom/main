declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        ready: () => void
        expand: () => void
        close: () => void
        sendData: (data: string) => void
        initData: string
        initDataUnsafe: {
          user?: {
            id: number
            first_name: string
            last_name?: string
            username?: string
          }
          start_param?: string
        }
        colorScheme: 'light' | 'dark'
        themeParams: {
          bg_color?: string
          text_color?: string
          hint_color?: string
          link_color?: string
          button_color?: string
          button_text_color?: string
        }
        MainButton: {
          text: string
          show: () => void
          hide: () => void
          onClick: (fn: () => void) => void
          offClick: (fn: () => void) => void
          showProgress: (leaveActive?: boolean) => void
          hideProgress: () => void
          isVisible: boolean
          setParams: (params: { text?: string; color?: string; text_color?: string; is_active?: boolean }) => void
        }
        BackButton: {
          show: () => void
          hide: () => void
          onClick: (fn: () => void) => void
          offClick: (fn: () => void) => void
          isVisible: boolean
        }
        HapticFeedback: {
          impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void
          notificationOccurred: (type: 'error' | 'success' | 'warning') => void
          selectionChanged: () => void
        }
        showAlert: (message: string, callback?: () => void) => void
        showConfirm: (message: string, callback?: (confirmed: boolean) => void) => void
        isExpanded: boolean
        viewportHeight: number
        viewportStableHeight: number
        platform: string
      }
    }
  }
}

export function useTelegram() {
  const tg = window.Telegram?.WebApp

  const user = tg?.initDataUnsafe?.user

  function ready() {
    tg?.ready()
    tg?.expand()
  }

  function haptic(type: 'light' | 'medium' | 'heavy' = 'light') {
    tg?.HapticFeedback?.impactOccurred(type)
  }

  function notify(type: 'success' | 'error' | 'warning') {
    tg?.HapticFeedback?.notificationOccurred(type)
  }

  return {
    tg,
    user,
    ready,
    haptic,
    notify,
    isDark: tg?.colorScheme === 'dark' || !tg,
    platform: tg?.platform || 'web',
  }
}
