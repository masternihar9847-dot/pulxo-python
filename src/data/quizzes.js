export const QUIZ_CHAPTERS = [
    {
        id: 'ch1',
        title: 'Chapter 1: Basics & Control Flow',
        description: 'Master variables, core operators, conditionals, and range-based loops.'
    },
    {
        id: 'ch2',
        title: 'Chapter 2: Sequences & Mutability',
        description: 'Understand list slicing, dictionary retrieval, and tuple immutability.'
    },
    {
        id: 'ch3',
        title: 'Chapter 3: Functions & Scope',
        description: 'Learn parameter passing, default arguments, and global vs local scopes.'
    },
    {
        id: 'ch4',
        title: 'Chapter 4: File Handling & Stack',
        description: 'Master text/binary file modes, CSV parsing, and Stack operations.'
    }
];

export const QUIZ_PUZZLES = {
    'ch1': [
        {
            id: 'pz_basics_1',
            title: 'Range Loop Operator',
            type: 'output',
            difficulty: 'Easy',
            points: 20,
            question: 'Predict the final value of the sum printed by this range loop:',
            code: `total = 0
for i in range(1, 6, 2):
    total += i
print(total)`,
            options: ['9', '6', '15', '5'],
            correctAnswer: '9',
            explanation: 'The range(1, 6, 2) starts at 1, ends before 6, and steps by 2. This generates the numbers 1, 3, and 5. Adding them up yields: 1 + 3 + 5 = 9.'
        },
        {
            id: 'pz_basics_2',
            title: 'Ternary Flow Condition',
            type: 'output',
            difficulty: 'Easy',
            points: 20,
            question: 'What message is outputted by this short conditional assignment?',
            code: `x = 10
y = 20
result = "X is greater" if x > y else "Y is greater"
print(result)`,
            options: ['X is greater', 'Y is greater', 'True', 'False'],
            correctAnswer: 'Y is greater',
            explanation: 'This is Python\'s conditional expression (ternary operator). Since x > y (10 > 20) is False, it returns the value after the "else" clause: "Y is greater".'
        },
        {
            id: 'pz_basics_3',
            title: 'Division Operators',
            type: 'output',
            difficulty: 'Medium',
            points: 20,
            question: 'What is printed by floor division (//) and modulo (%) operators in this snippet?',
            code: `a = 11
b = 4
print(a // b, a % b)`,
            options: ['2.75 3', '2 3', '3 2', '2 1'],
            correctAnswer: '2 3',
            explanation: '// performs floor division returning the quotient as an integer (2). % returns the remainder after division (3). So the output is "2 3".'
        }
    ],
    'ch2': [
        {
            id: 'pz_seq_1',
            title: 'List Slicing Explorer',
            type: 'output',
            difficulty: 'Easy',
            points: 20,
            question: 'What is the output of the following list slice?',
            code: `my_list = [10, 20, 30, 40, 50, 60]
print(my_list[1:5:2])`,
            options: ['[20, 40]', '[20, 30, 40, 50]', '[10, 30, 50]', '[20, 40, 60]'],
            correctAnswer: '[20, 40]',
            explanation: 'The slice starts at index 1 (20), stops before index 5 (60), with a step of 2. So it gets the elements at index 1 and 3, which are 20 and 40.'
        },
        {
            id: 'pz_seq_2',
            title: 'Safe Dictionary Retrieval',
            type: 'output',
            difficulty: 'Medium',
            points: 20,
            question: 'What value is printed after running this dictionary get() logic?',
            code: `data = {"apple": 5, "banana": 3}
data["cherry"] = data.get("cherry", 2) + data.get("apple", 0)
print(data["cherry"])`,
            options: ['7', '5', '2', 'KeyError'],
            correctAnswer: '7',
            explanation: 'data.get("cherry", 2) returns the default value 2 because "cherry" is not yet in the dictionary. data.get("apple", 0) returns 5. Adding them up gives 7, which is then printed.'
        },
        {
            id: 'pz_seq_3',
            title: 'Tuple Mutability Bug',
            type: 'bug_hunt',
            difficulty: 'Medium',
            points: 20,
            question: 'Identify the line index (0-based) that will raise a TypeError in the code below:',
            code: `0: my_tuple = (10, 20, 30)
1: list_repr = list(my_tuple)
2: list_repr[1] = 99
3: my_tuple[1] = 99
4: print(my_tuple)`,
            options: ['Line 1', 'Line 2', 'Line 3', 'Line 4'],
            correctAnswer: 'Line 3',
            explanation: 'Tuples are immutable in Python, which means their elements cannot be changed after creation. Line 3 raises a TypeError because it tries to assign a new value to my_tuple[1].'
        }
    ],
    'ch3': [
        {
            id: 'pz_func_1',
            title: 'Global Modifier Scope',
            type: 'output',
            difficulty: 'Medium',
            points: 20,
            question: 'What is printed after calling modify_val()?',
            code: `val = 100
def modify_val():
    global val
    val = 200
    print(val, end=" ")

modify_val()
print(val)`,
            options: ['200 100', '100 200', '200 200', '100 100'],
            correctAnswer: '200 200',
            explanation: 'The "global val" keyword inside modify_val() binds the local name to the module-level variable. Modifying it updates the variable globally. So both print statements print 200.'
        },
        {
            id: 'pz_func_2',
            title: 'Mutable Default Argument',
            type: 'output',
            difficulty: 'Hard',
            points: 20,
            question: 'What does the second call to add_item return? (Pay close attention to list sharing!)',
            code: `def add_item(item, item_list=[]):
    item_list.append(item)
    return item_list

add_item(1)
print(add_item(2))`,
            options: ['[2]', '[1, 2]', 'None', 'TypeError'],
            correctAnswer: '[1, 2]',
            explanation: 'Default arguments in Python are evaluated once when the function is defined. Subsequent calls that omit the argument reuse the exact same list instance. Thus, add_item(1) populates the default list with 1, and add_item(2) appends 2 to that same list, resulting in [1, 2].'
        },
        {
            id: 'pz_func_3',
            title: 'Keyword Arguments Routing',
            type: 'output',
            difficulty: 'Easy',
            points: 20,
            question: 'What is the output of the display() call using mixed keyword arguments?',
            code: `def display(a, b=5, c=10):
    print(a, b, c)

display(c=30, a=10)`,
            options: ['10 5 30', '30 5 10', '10 30 10', '10 5 10'],
            correctAnswer: '10 5 30',
            explanation: 'We pass c=30 and a=10 keyword arguments. b is omitted, so it takes its default value of 5. The values are printed in order (a, b, c), yielding "10 5 30".'
        }
    ],
    'ch4': [
        {
            id: 'pz_file_1',
            title: 'Binary Write Mode',
            type: 'fill_blank',
            difficulty: 'Medium',
            points: 20,
            question: 'Which open mode string is required to correctly write binary data to a file using pickle?',
            code: `import pickle
data = {"roll": 101, "score": 95}
with open("student.dat", "___") as f:
    pickle.dump(data, f)`,
            options: ['w', 'wb', 'rb', 'ab'],
            correctAnswer: 'wb',
            explanation: 'To write serialized objects to a binary file, the open mode must be "wb" (write binary).'
        },
        {
            id: 'pz_file_2',
            title: 'CSV Reader Navigation',
            type: 'output',
            difficulty: 'Hard',
            points: 20,
            question: 'If "student.csv" contains:\nRoll,Name\n101,Anshu\n102,Grishm\nWhat is outputted by this script?',
            code: `import csv
with open("student.csv") as f:
    reader = csv.reader(f)
    records = list(reader)
print(records[1][1])`,
            options: ['Roll', 'Name', '101', 'Anshu'],
            correctAnswer: 'Anshu',
            explanation: 'csv.reader creates a list of lists. records[0] is ["Roll", "Name"]. records[1] is the second row ["101", "Anshu"]. The element records[1][1] is "Anshu".'
        },
        {
            id: 'pz_file_3',
            title: 'Stack List Emulation',
            type: 'output',
            difficulty: 'Medium',
            points: 20,
            question: 'What is the final state of the stack after these append/pop actions?',
            code: `stack = []
def push(s, v):
    s.append(v)
def pop(s):
    if len(s) > 0:
        return s.pop()

push(stack, 5)
push(stack, 10)
pop(stack)
push(stack, 15)
print(stack)`,
            options: ['[5, 10, 15]', '[5, 15]', '[15]', '[10, 15]'],
            correctAnswer: '[5, 15]',
            explanation: 'First, push 5 (stack = [5]). Then push 10 (stack = [5, 10]). Calling pop() removes 10 from the end (stack = [5]). Then push 15 adds 15 to the end (stack = [5, 15]).'
        }
    ]
};
