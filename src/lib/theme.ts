const monochrome = Boolean(process.env.NO_COLOR) || process.env.TERM === 'dumb'

export const theme = monochrome
	? {
			accent: '#ffffff',
			border: '#888888',
			text: '#ffffff',
			muted: '#b8b8b8',
			tab: '#292929',
			selection: '#dedede',
			selectedText: '#101010',
			selectedDetail: '#303030',
			warning: '#dddddd',
			error: '#ffffff',
			success: '#ffffff'
		}
	: {
			accent: '#72dece',
			border: '#627f97',
			text: '#e5edf5',
			muted: '#a3b8c9',
			tab: '#182b36',
			selection: '#224b58',
			selectedText: '#b0fff1',
			selectedDetail: '#c4e0ea',
			warning: '#ffd084',
			error: '#ff9f9b',
			success: '#94dfac'
		}

export const selectionColors = {
	textColor: theme.text,
	focusedTextColor: theme.text,
	selectedBackgroundColor: theme.selection,
	selectedTextColor: theme.selectedText,
	selectedDescriptionColor: theme.selectedDetail
}
