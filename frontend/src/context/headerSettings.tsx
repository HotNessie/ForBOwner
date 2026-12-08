import { createContext, useContext, useEffect, useState, type DependencyList, type ReactNode } from 'react'

// 현재 페이지가 헤더에 심는 UI를 담는 컨텍스트.
//  - content: 설정(기어) 메뉴 안에 들어가는 UI
//  - actions: 기어 버튼 바로 옆에 놓이는 버튼들
// 헤더는 이 값을 읽어 렌더하고, 각 페이지는 useHeaderSettings / useHeaderActions로 등록/해제한다.
interface HeaderSettingsCtx {
  content: ReactNode
  setContent: (node: ReactNode) => void
  actions: ReactNode
  setActions: (node: ReactNode) => void
}

const HeaderSettingsContext = createContext<HeaderSettingsCtx>({
  content: null,
  setContent: () => {},
  actions: null,
  setActions: () => {},
})

export function HeaderSettingsProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ReactNode>(null)
  const [actions, setActions] = useState<ReactNode>(null)
  return (
    <HeaderSettingsContext.Provider value={{ content, setContent, actions, setActions }}>
      {children}
    </HeaderSettingsContext.Provider>
  )
}

// 헤더에서 현재 등록된 페이지 설정 UI를 읽음
export function useHeaderSettingsContent() {
  return useContext(HeaderSettingsContext).content
}

// 헤더에서 현재 등록된 페이지 버튼(기어 옆)을 읽음
export function useHeaderActionsContent() {
  return useContext(HeaderSettingsContext).actions
}

// 페이지에서 자기 설정 UI를 헤더 기어 메뉴에 등록. deps가 바뀌면 갱신, 언마운트 시 해제.
// content는 매 렌더 새로 만들어지므로 deps로 갱신 시점을 제어한다.
export function useHeaderSettings(content: ReactNode, deps: DependencyList) {
  const { setContent } = useContext(HeaderSettingsContext)
  useEffect(() => {
    setContent(content)
    return () => setContent(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

// 페이지에서 기어 옆에 놓을 버튼을 등록. 사용법은 useHeaderSettings와 같다.
export function useHeaderActions(actions: ReactNode, deps: DependencyList) {
  const { setActions } = useContext(HeaderSettingsContext)
  useEffect(() => {
    setActions(actions)
    return () => setActions(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
