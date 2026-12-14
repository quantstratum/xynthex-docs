// @ts-check
// Expressive Code: the xynthex-dark and xynthex-light themes and the frame chrome of the design.
import { defineEcConfig } from '@astrojs/starlight/expressive-code';

/** Syntax roles of the design, one palette per mode. */
const palettes = {
  dark: {
    bg: '#191d24',
    text: '#f5f6f8',
    key: '#b3a8ff',
    string: '#5fe0a8',
    number: '#f5b83d',
    keyword: '#33c7e0',
    comment: '#656d7b',
    punct: '#b3b9c4',
  },
  light: {
    bg: '#f5f6f8',
    text: '#0d0f13',
    key: '#5a47e0',
    string: '#0b8f63',
    number: '#b57f06',
    keyword: '#0e8aa0',
    comment: '#8a92a0',
    punct: '#474e5b',
  },
};

/** @param {'dark' | 'light'} type */
const xynthexTheme = (type) => {
  const c = palettes[type];
  return {
    name: `xynthex-${type}`,
    type,
    colors: {
      'editor.background': c.bg,
      'editor.foreground': c.text,
      'editor.selectionBackground': type === 'dark' ? '#6e5cf640' : '#5a47e033',
    },
    tokenColors: [
      { settings: { foreground: c.text } },
      { scope: ['punctuation', 'meta.brace', 'keyword.operator', 'meta.structure.dictionary.json'], settings: { foreground: c.punct } },
      { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c.comment, fontStyle: '' } },
      { scope: ['string', 'punctuation.definition.string', 'string.quoted', 'string.unquoted'], settings: { foreground: c.string } },
      {
        scope: [
          'support.type.property-name',
          'support.type.property-name.json',
          'punctuation.support.type.property-name',
          'meta.object-literal.key',
          'entity.name.tag',
          'entity.name.function',
          'support.function',
          'entity.name.command',
          'entity.name.function.call',
          'variable.function',
        ],
        settings: { foreground: c.key },
      },
      {
        scope: ['constant.numeric', 'variable.other.normal', 'variable.other.readwrite.shell', 'punctuation.definition.variable', 'variable.parameter', 'variable.language'],
        settings: { foreground: c.number },
      },
      {
        scope: ['keyword', 'storage', 'constant.language', 'constant.other.option', 'constant.other', 'support.type', 'entity.name.type', 'keyword.other.http', 'keyword.control'],
        settings: { foreground: c.keyword },
      },
    ],
  };
};

export default defineEcConfig({
  themes: [xynthexTheme('dark'), xynthexTheme('light')],
  useStarlightUiThemeColors: false,
  styleOverrides: {
    borderRadius: '6px',
    borderColor: 'var(--sl-color-hairline)',
    borderWidth: '1px',
    codeFontFamily: 'var(--__sl-font-mono)',
    codeFontSize: '0.8125rem',
    codeLineHeight: '1.6',
    codePaddingBlock: '0.875rem',
    codePaddingInline: '1rem',
    codeBackground: 'var(--xx-inset)',
    codeForeground: 'var(--sl-color-white)',
    uiFontFamily: 'var(--__sl-font-mono)',
    uiFontSize: '0.75rem',
    uiFontWeight: '400',
    uiLineHeight: '1.5',
    uiPaddingBlock: '0.5rem',
    uiPaddingInline: '0.875rem',
    focusBorder: 'var(--sl-color-accent)',
    scrollbarThumbColor: 'var(--xx-strong)',
    scrollbarThumbHoverColor: 'var(--sl-color-gray-4)',
    frames: {
      frameBoxShadowCssValue: 'none',
      editorBackground: 'var(--xx-inset)',
      editorTabBarBackground: 'var(--xx-elevated)',
      editorTabBarBorderColor: 'transparent',
      editorTabBarBorderBottomColor: 'var(--sl-color-hairline)',
      editorActiveTabBackground: 'var(--xx-inset)',
      editorActiveTabForeground: 'var(--sl-color-white)',
      editorActiveTabBorderColor: 'var(--sl-color-accent)',
      editorActiveTabIndicatorTopColor: 'var(--sl-color-accent)',
      editorActiveTabIndicatorBottomColor: 'transparent',
      editorActiveTabIndicatorHeight: '2px',
      editorTabsMarginInlineStart: '0',
      editorTabsMarginBlockStart: '0',
      editorTabBorderRadius: '0',
      terminalBackground: 'var(--xx-inset)',
      terminalTitlebarBackground: 'var(--xx-elevated)',
      terminalTitlebarForeground: 'var(--sl-color-gray-3)',
      terminalTitlebarDotsForeground: 'var(--xx-strong)',
      terminalTitlebarDotsOpacity: '1',
      terminalTitlebarBorderBottomColor: 'var(--sl-color-hairline)',
      inlineButtonBackground: 'transparent',
      inlineButtonBackgroundIdleOpacity: '0',
      inlineButtonBackgroundHoverOrFocusOpacity: '0',
      inlineButtonBackgroundActiveOpacity: '0',
      inlineButtonForeground: 'var(--sl-color-gray-2)',
      inlineButtonBorder: 'transparent',
      inlineButtonBorderOpacity: '0',
      tooltipSuccessBackground: 'var(--sl-color-green)',
      tooltipSuccessForeground: '#090a0d',
    },
  },
});
