import csv,xlsxwriter
w=xlsxwriter.Workbook('public/questions.xlsx')
s=w.add_worksheet('Questions')
f=w.add_format({'bold':True,'font_color':'white','bg_color':'#112B43'})
b=w.add_format({'text_wrap':True,'valign':'vcenter','font_color':'#112B43','bg_color':'#EFF8F6'})
for i,r in enumerate(csv.reader(open('public/questions.csv'))):
 s.write_row(i,0,r,f if i==0 else b);s.set_row(i,26 if i==0 else 95)
s.set_column('A:P',22);s.set_column('E:E',44);s.set_column('K:K',44);s.freeze_panes(1,1)
s.data_validation('J2:J501',{'validate':'list','source':['A','B','C','D']})
w.close()
