from pathlib import Path
import re

for category, filename, heading in [('restaurant', 'RestaurantDashboardPage.jsx', 'Recent Orders'), ('hotel', 'HotelDashboardPage.jsx', 'Recent Reservations')]:
    p = Path(f'frontend/src/modules/{category}/pages/{filename}')
    s = p.read_text(encoding='utf-8')
    row3 = s.index('ROW 3:')
    start = s.rfind('      {/*', 0, row3)
    chart_start = s.index('      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">', row3) + len('      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">\n')
    glance_start = s.index('        {/* Today at a Glance', chart_start)
    charts = s[chart_start:glance_start].rstrip()
    glance_end = s.index('\n      </div>\n', glance_start)
    glance = s[glance_start:glance_end].rstrip()
    row4 = s.index('ROW 4 & 5:', glance_end)
    analytics_start = s.index('        <div className="xl:col-span-9 grid', row4)
    recent_heading = s.index(f'<span>{heading}</span>', analytics_start)
    recent_start = s.rfind('        {/*', analytics_start, recent_heading)
    analytics = s[analytics_start:recent_start].rstrip()
    recent_end = s.rindex('      </div>\n    </div>\n  );\n}')
    recent = s[recent_start:recent_end].rstrip()
    recent = recent.replace('xl:col-span-3 rounded-2xl', 'min-w-0 min-h-0 h-[420px] xl:h-full overflow-hidden rounded-2xl', 1)
    if category == 'restaurant':
        recent = recent.replace('space-y-2.5 flex-1 overflow-y-auto', 'min-h-0 space-y-3 flex-1 overflow-y-auto', 1)
    else:
        recent = recent.replace('          <div>\n', '          <div className="min-h-0 flex-1 flex flex-col">\n', 1)
        recent = recent.replace('space-y-2.5 no-scrollbar overflow-hidden', 'min-h-0 flex-1 space-y-3 no-scrollbar overflow-y-auto', 1)
    analytics = analytics.replace('xl:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-9 gap-4', 'lg:col-span-12 lg:col-start-1 lg:row-start-2 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-4 xl:contents', 1)
    count = [0]
    def slot(match):
        index = count[0]
        count[0] += 1
        return f'className="xl:self-stretch xl:col-span-3 xl:col-start-{[1,4,7][index % 3]} xl:row-start-{2 if index < 3 else 3} rounded-2xl'
    analytics = re.sub(r'className="xl:col-span-3 rounded-2xl', slot, analytics)
    assert count[0] == 6, (filename, count)
    glance = glance.replace('lg:col-span-3 rounded-2xl', 'xl:col-span-3 xl:col-start-10 xl:row-start-3 self-start h-fit rounded-2xl', 1)
    glance = glance.replace('p-4 sm:p-5 shadow-', 'p-4 shadow-', 1).replace('space-y-3 flex-1 flex flex-col justify-center', 'space-y-2 flex flex-col', 1)
    insert = analytics.rfind('        </div>')
    analytics = analytics[:insert] + glance + '\n' + analytics[insert:]
    s = s[:start] + '''      {/* Shared business dashboard arrangement: tall activity panel and lower-right financial summary. */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 min-w-0 min-h-[420px] grid grid-cols-1 lg:grid-cols-9 gap-4 items-stretch">
''' + charts + '''
        </div>
        <aside aria-label="Recent business activity" className="lg:col-span-3 lg:col-start-10 lg:row-start-1 xl:row-span-2 xl:self-stretch min-h-0 min-w-0">
''' + recent + '''
        </aside>
''' + analytics + '''
      </div>
    </div>
  );
}
'''
    s = "import RecentActivityRow from '@/shared/components/ui/RecentActivityRow';\n" + s
    p.write_text(s, encoding='utf-8')
