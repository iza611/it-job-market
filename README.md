# IT jobs: pay and workforce

A small, accessible web page that shows how yearly pay in IT changes with years of experience (world, Europe, Poland; all IT roles and data/AI roles), and how the number and age of ICT specialists in Europe changed from 2011 to 2025.

## Files

- `index.html`: the page's content and structure
- `style.css`: how it looks, including dark mode and phone layout
- `script.js`: draws the chart and table when you pick a place or role
- `data.js`: the summarised pay numbers
- `trends.js`: draws the workforce line charts, tables and the country picker
- `eurostat-data.js`: the Eurostat workforce numbers, 2011–2025

## Data

- Pay data: [Stack Overflow Developer Survey 2026](https://survey.stackoverflow.co/), Stack Exchange Inc., used under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Workforce data: Eurostat, [ICT specialists in employment](https://ec.europa.eu/eurostat/databrowser/view/isoc_sks_itspt/default/table) and [ICT specialists by age](https://ec.europa.eu/eurostat/databrowser/view/isoc_sks_itspa/default/table).

## Accessibility

- Works with a keyboard alone (Tab, arrow keys, and a "Skip to main content" link)
- The chart's numbers are also in a real table for screen readers, and changes are announced
- Fits phone screens, supports dark mode and high-contrast mode
